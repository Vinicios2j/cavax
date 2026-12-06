import { api, setCsrf, formatBRL, escapeHtml, showFieldErrors, setStatus, orderUrl, IS_STATIC } from './lib/api.js';
import { cart } from './lib/cart.js';
import { emit } from './lib/track.js';
import { legalVersions, preloadLegal } from './lib/legal.js';
import { storedCreatorCode } from './lib/creator-ref.js';
import { pushOnce, ecommerceItems } from './lib/gtm.js';

preloadLegal();

const form = document.getElementById('checkoutForm');
const itemsEl = document.querySelector('[data-checkout-items]');
const summaryEl = document.querySelector('[data-cart-summary]');
const submit = form.querySelector('button[type="submit"]');

let lastCart = null;
// Gateway dos pedidos novos (vem de /site/settings): 'infinitepay' ou 'mercadopago'.
let gateway = 'mercadopago';
const gatewayName = () => (gateway === 'infinitepay' ? 'InfinitePay' : 'Mercado Pago');
// Cupom: o navegador só mostra a estimativa; o servidor valida dono, validade, uso único e recalcula.
let coupon = null; // { code, percent, discountCents }
const COUPON_KEY = 'cavax_coupon';

/** Mostra o total conforme a forma de pagamento (PIX com desconto). O servidor recalcula ao criar o pedido. */
function renderTotals() {
  if (!lastCart) return;
  const pix = form.querySelector('input[name="paymentMethod"]:checked')?.value === 'pix';
  const pixCents = pix ? lastCart.pix.discountCents : 0;
  const couponCents = coupon ? coupon.discountCents : 0;
  // Não acumulam: vale o maior (mesma regra do servidor).
  const useCoupon = couponCents > 0 && couponCents >= pixCents;
  const discount = useCoupon ? couponCents : pixCents;
  const shipping = lastCart.shipping.mode === 'a_combinar' ? 0 : lastCart.shipping.cents;
  const total = lastCart.subtotalCents - discount + shipping;
  summaryEl.innerHTML = `<dt>Subtotal</dt><dd>${formatBRL(lastCart.subtotalCents)}</dd>
    ${discount ? `<dt>${useCoupon ? `Cupom ${escapeHtml(coupon.code)} (${coupon.percent}%)` : lastCart.pix.perProduct ? 'Desconto PIX' : `Desconto PIX (${lastCart.pix.percent}%)`}</dt><dd class="discount">− ${formatBRL(discount)}</dd>` : ''}
    <dt>Frete</dt><dd>${lastCart.shipping.mode === 'a_combinar' ? 'A combinar' : formatBRL(lastCart.shipping.cents)}</dd>
    <dt class="total">Total</dt><dd class="total">${formatBRL(total)}</dd>
    ${coupon && pix && !useCoupon ? `<dt class="pix-hint">Cupom</dt><dd class="pix-hint">não aplicado: o desconto do PIX é maior</dd>` : ''}
    ${!pix && !useCoupon && lastCart.pix.discountCents ? `<dt class="pix-hint">${gateway === 'infinitepay' ? 'Pagando no Pix' : 'No PIX'}</dt><dd class="pix-hint">${formatBRL(lastCart.pix.totalCents)}</dd>` : ''}`;
}

// ---------- Resumo da contratação (serviços e produtos com condições comerciais) ----------
// Mostra o que está e o que não está incluído, prazos, hospedagem, domínio, suporte e propriedade, com os
// mesmos rótulos da página do produto. O aceite vem desmarcado e é exigido pelo servidor.
const contractBox = document.createElement('section');
contractBox.className = 'contract-summary';
contractBox.hidden = true;
contractBox.setAttribute('aria-labelledby', 'contractTitle');
form.querySelector('#acceptTerms')?.closest('.field-check')?.before(contractBox);

function contractHtml(lines) {
  const pix = form.querySelector('input[name="paymentMethod"]:checked')?.value === 'pix';
  const list = (title, items, cls) => (items.length ? `<div class="cs-list ${cls}"><h4>${title}</h4><ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul></div>` : '');
  return `<h3 id="contractTitle">Resumo da contratação</h3>
    <p class="cs-intro">Confira antes de pagar. Estas condições ficam registradas no seu pedido e não mudam se o produto for alterado depois.</p>
    ${lines
      .map((l) => {
        const c = l.contract;
        const pay = c.payment || {};
        const g = gatewayName();
        const payText = gateway === 'infinitepay'
          ? `Pix ou cartão na InfinitePay${pay.installmentsEnabled === false ? ' (cartão sem parcelamento combinado)' : ', cartão em até 12x'} — parcelas e juros confirmados na página de pagamento da InfinitePay`
          : pix ? 'PIX à vista' : pay.installmentsEnabled ? `Cartão pelo ${g}, em até ${Number(pay.maxInstallments)}x (parcelas e juros confirmados no checkout do ${g})` : pay.installmentsEnabled === false ? `Cartão pelo ${g}, sem parcelamento` : `Cartão pelo ${g} (parcelas e juros confirmados no checkout)`;
        return `<article class="cs-item">
          <header><strong>${l.quantity}× ${escapeHtml(l.name)}</strong><span>${formatBRL(l.totalCents)}</span></header>
          <p class="cs-pay"><span>Forma de pagamento:</span> ${escapeHtml(payText)}</p>
          ${c.facts.length ? `<dl class="cs-facts">${c.facts.map((f) => `<dt>${escapeHtml(f.label)}</dt><dd class="st-${escapeHtml(f.state)}">${escapeHtml(f.value)}</dd>`).join('')}</dl>` : ''}
          <div class="cs-cols">${list('Incluído', c.included, 'yes')}${list('Não incluído', c.notIncluded, 'no')}${list('Opcional (cobrado à parte)', c.optional, 'opt')}</div>
          ${l.slug ? `<p class="cs-more"><a href="/loja/produto/?p=${encodeURIComponent(l.slug)}" target="_blank" rel="noopener">Ver todas as condições do produto<span class="sr-only"> (abre em nova aba)</span></a></p>` : ''}
        </article>`;
      })
      .join('')}
    <div class="field field-check">
      <input type="checkbox" id="acceptContract" name="acceptContract">
      <label for="acceptContract">Li o resumo da contratação acima e concordo com as condições deste(s) produto(s).</label>
      <p class="field-error" data-error-for="acceptContract"></p>
    </div>`;
}

function renderContract() {
  const lines = (lastCart?.lines || []).filter((l) => l.contract);
  if (!lines.length) {
    contractBox.hidden = true;
    contractBox.replaceChildren();
    return;
  }
  const wasChecked = form.querySelector('#acceptContract')?.checked || false;
  contractBox.innerHTML = contractHtml(lines);
  contractBox.hidden = false;
  form.querySelector('#acceptContract').checked = wasChecked;
}

// Campo de cupom (inserido aqui para servir às páginas do servidor e do site estático).
const couponBox = document.createElement('div');
couponBox.className = 'coupon-form';
couponBox.innerHTML = `<label for="couponCode">Cupom de desconto</label>
  <div class="coupon-row"><input id="couponCode" name="couponCode" maxlength="30" autocomplete="off" spellcheck="false" inputmode="latin" data-no-track>
  <button class="btn btn-outline" type="button" data-coupon-apply>Aplicar</button></div>
  <small class="coupon-status" aria-live="polite"></small>`;
summaryEl.insertAdjacentElement('afterend', couponBox);
const couponStatus = couponBox.querySelector('.coupon-status');
async function applyCoupon(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) {
    coupon = null;
    sessionStorage.removeItem(COUPON_KEY);
    couponStatus.textContent = '';
    renderTotals();
    return;
  }
  if (!/^[A-Z0-9-]{4,30}$/.test(clean)) {
    couponStatus.textContent = 'Cupom inválido.';
    return;
  }
  await sessionReady;
  try {
    const paymentMethod = form.querySelector('input[name="paymentMethod"]:checked')?.value || 'mercadopago';
    const { data } = await api('/customers/me/coupon/check', { method: 'POST', body: { code: clean, items: cart.items(), paymentMethod } });
    coupon = { code: data.code, percent: data.percent, discountCents: data.discountCents };
    sessionStorage.setItem(COUPON_KEY, data.code);
    couponStatus.textContent = `Cupom de ${data.percent}% válido até ${new Date(data.expiresAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}. Não acumula com o desconto do PIX: vale o maior.`;
  } catch (error) {
    coupon = null;
    sessionStorage.removeItem(COUPON_KEY);
    couponStatus.textContent = error.message;
  }
  renderTotals();
}
const couponInput = couponBox.querySelector('#couponCode');
couponBox.querySelector('[data-coupon-apply]').addEventListener('click', () => applyCoupon(couponInput.value));
couponInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault(); // não envia o formulário do pedido
  applyCoupon(couponInput.value);
});

// Código de criador de conteúdo (opcional): só credita o criador, não dá desconto.
let creator = null; // { code, name }
const creatorBox = document.createElement('div');
creatorBox.className = 'coupon-form creator-form';
creatorBox.innerHTML = `<label for="creatorCode">Código de criador <span class="optional">(opcional)</span></label>
  <div class="coupon-row"><input id="creatorCode" name="creatorCode" maxlength="20" autocomplete="off" spellcheck="false" autocapitalize="characters" data-no-track aria-describedby="creatorStatus">
  <button class="btn btn-outline" type="button" data-creator-apply>Aplicar</button></div>
  <small class="coupon-status" id="creatorStatus" data-error-for="creatorCode" aria-live="polite"></small>`;
couponBox.insertAdjacentElement('afterend', creatorBox);
const creatorInput = creatorBox.querySelector('#creatorCode');
const creatorStatus = creatorBox.querySelector('#creatorStatus');
async function applyCreator(code) {
  const clean = String(code || '').trim().toUpperCase();
  creator = null;
  creatorInput.value = clean;
  if (!clean) {
    creatorStatus.textContent = '';
    return;
  }
  if (!/^[A-Z0-9-]{3,20}$/.test(clean)) {
    creatorStatus.textContent = 'Código de criador inválido.';
    return;
  }
  try {
    const { data } = await api(`/creators/check?code=${encodeURIComponent(clean)}`);
    if (data.valid) {
      creator = { code: data.code, name: data.name };
      creatorStatus.textContent = `Código de ${data.name} aplicado. Obrigado por apoiar!`;
    } else creatorStatus.textContent = 'Código de criador não encontrado. Confira ou deixe em branco.';
  } catch (error) {
    creatorStatus.textContent = error.message;
  }
}
creatorBox.querySelector('[data-creator-apply]').addEventListener('click', () => applyCreator(creatorInput.value));
creatorInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  applyCreator(creatorInput.value);
});
if (storedCreatorCode()) applyCreator(storedCreatorCode());

async function loadSummary() {
  const items = cart.items();
  if (!items.length) {
    window.location.replace('/loja/carrinho/');
    return;
  }
  try {
    const { data } = await api('/cart/validate', { method: 'POST', body: { items } });
    cart.syncFrom(data.lines);
    if (!data.lines.length) {
      window.location.replace('/loja/carrinho/');
      return;
    }
    itemsEl.innerHTML = data.lines.map((l) => `<div><span>${l.quantity}× ${escapeHtml(l.name)}</span><span>${formatBRL(l.totalCents)}</span></div>`).join('');
    lastCart = data;
    renderTotals();
    renderContract();
    emit('checkout_start', { items: Math.min(50, data.lines.length) });
    // Google: início real do checkout (carrinho calculado no servidor). Uma vez por carrinho nesta aba.
    const signature = data.lines.map((l) => `${l.productId}x${l.quantity}`).join('-');
    pushOnce(`checkout_${signature}`, 'begin_checkout', { ecommerce: { currency: 'BRL', value: data.subtotalCents / 100, items: ecommerceItems(data.lines) } }, { ecommerce: true });
    const saved = sessionStorage.getItem(COUPON_KEY);
    if (saved && !coupon) {
      couponInput.value = saved;
      applyCoupon(saved);
    }
    if (data.issues.length) setStatus(form, data.issues.map((i) => i.message).join(' '), 'error');
  } catch (error) {
    setStatus(form, error.message, 'error');
  }
}

// Cliente logado: obtém o token CSRF da sessão.
const sessionReady = api('/customers/me')
  .then(({ data }) => {
    if (!data.customer) {
      window.location.replace('/conta/?voltar=/loja/checkout/&motivo=checkout');
      return;
    }
    setCsrf(data.csrfToken);
    // Site estático: os dados da conta são preenchidos aqui (no servidor eles já vêm no HTML).
    if (IS_STATIC) {
      const c = data.customer;
      document.querySelector('[data-buyer-name]').textContent = c.name;
      document.querySelector('[data-buyer-email]').textContent = c.email;
      if (!form.name.value) form.name.value = c.name || '';
      if (!form.phone.value) form.phone.value = c.phone || '';
      if (!form.document.value) form.document.value = c.document || '';
      const email = document.getElementById('c-email');
      if (email) email.value = c.email;
    }
  })
  .catch(() => {});

// CPF obrigatório somente para PIX
const cpfHint = form.querySelector('[data-cpf-hint]');
function updateCpfHint() {
  const pix = form.querySelector('input[name="paymentMethod"]:checked')?.value === 'pix';
  form.document.required = pix;
  if (cpfHint) cpfHint.textContent = pix ? '(obrigatório para PIX)' : '(opcional, para nota fiscal)';
}
form.querySelectorAll('input[name="paymentMethod"]').forEach((r) =>
  r.addEventListener('change', () => {
    updateCpfHint();
    renderTotals();
    renderContract();
  })
);
updateCpfHint();

// CEP: máscara + preenchimento automático pela ViaCEP (consultada pelo nosso servidor)
const cepStatus = document.getElementById('cep-status');
let lastCep = '';
form.zip?.addEventListener('input', async () => {
  const d = form.zip.value.replace(/\D/g, '').slice(0, 8);
  form.zip.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  if (d.length !== 8 || d === lastCep) return;
  lastCep = d;
  cepStatus.textContent = 'Buscando endereço…';
  try {
    const { data } = await api(`/cep/${d}`);
    if (data.street) form.street.value = data.street;
    if (data.district) form.district.value = data.district;
    form.city.value = data.city;
    form.state.value = data.state;
    if (!form.complement.value && data.complement) form.complement.placeholder = data.complement;
    cepStatus.textContent = `Endereço encontrado: ${[data.street, data.district, `${data.city}/${data.state}`].filter(Boolean).join(', ')}. Informe o número.`;
    (data.street ? form.number : form.street).focus();
  } catch (error) {
    cepStatus.textContent = error.status === 404 ? 'CEP não encontrado. Confira o número ou preencha o endereço manualmente.' : error.message;
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await sessionReady;
  const f = Object.fromEntries(new FormData(form));
  const hasAddress = form.dataset.needsAddress === '1' || [f.zip, f.street, f.number, f.city].some((v) => v && v.trim());
  const payload = {
    items: cart.items(),
    customer: { name: f.name, phone: f.phone, document: f.document || null },
    address: hasAddress
      ? { zip: f.zip || '', street: f.street || '', number: f.number || '', complement: f.complement || null, district: f.district || '', city: f.city || '', state: f.state || '' }
      : null,
    paymentMethod: f.paymentMethod || '',
    notes: f.notes || null,
    couponCode: coupon ? coupon.code : null,
    // Se a pessoa digitou e não clicou em Aplicar, o servidor confere do mesmo jeito.
    creatorCode: creator ? creator.code : creatorInput.value.trim().toUpperCase() || null,
    acceptTerms: form.acceptTerms.checked,
    acceptContract: form.querySelector('#acceptContract')?.checked === true,
    legalVersions: legalVersions(['terms_of_purchase', 'returns', 'privacy'])
  };
  submit.disabled = true;
  setStatus(form, 'Registrando seu pedido…');
  try {
    const { data } = await api('/orders', { method: 'POST', body: payload });
    cart.clear();
    sessionStorage.removeItem(COUPON_KEY);
    if (data.payment?.checkoutUrl) {
      setStatus(form, 'Pedido criado! Redirecionando para o pagamento seguro…', 'success');
      window.location.href = data.payment.checkoutUrl;
    } else {
      // PIX: o QR Code é exibido na página do pedido.
      setStatus(form, 'Pedido criado! Abrindo o pagamento…', 'success');
      window.location.href = orderUrl(data.orderUrl || data.code);
    }
  } catch (error) {
    submit.disabled = false;
    if (error.status === 401) {
      window.location.href = '/conta/?voltar=/loja/checkout/&motivo=checkout';
      return;
    }
    if (error.code === 'CONFLICT' && Array.isArray(error.details)) {
      setStatus(form, `${error.message} ${error.details.map((d) => d.message).join(' ')}`, 'error');
      loadSummary();
      return;
    }
    const shown = showFieldErrors(form, error.details);
    setStatus(form, shown ? 'Revise os campos destacados.' : error.message, 'error');
  }
});

loadSummary();

/** InfinitePay: Pix e cartão ficam na mesma página de pagamento dela; o desconto Pix é aplicado lá. */
function useInfinitePay(pixPercent) {
  gateway = 'infinitepay';
  const box = form.querySelector('.payment-methods');
  if (!box || box.querySelector('input[value="infinitepay"]')) return;
  box.querySelectorAll('.pay-option').forEach((el) => {
    el.hidden = true;
    el.querySelector('input').checked = false;
  });
  const label = document.createElement('label');
  label.className = 'pay-option';
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'paymentMethod', value: 'infinitepay', checked: true });
  const span = document.createElement('span');
  const strong = document.createElement('strong');
  strong.textContent = 'Pix ou cartão de crédito';
  const pct = Number(pixPercent);
  if (pct > 0) {
    const badge = Object.assign(document.createElement('em'), { className: 'pix-badge', textContent: lastCart?.pix?.perProduct ? 'desconto no Pix' : `${String(pct).replace('.', ',')}% no Pix` });
    strong.append(' ', badge);
  }
  const small = document.createElement('small');
  small.textContent = `Pagamento seguro no ambiente da InfinitePay: Pix na hora ou cartão em até 12x.${pct > 0 ? ' O desconto do Pix é aplicado na página da InfinitePay (não acumula com cupom).' : ''}`;
  span.append(strong, small);
  label.append(input, span);
  box.querySelector('[data-error-for="paymentMethod"]').before(label);
  updateCpfHint();
  renderTotals();
  renderContract();
}

// Site estático: avisa se o pagamento online ainda não estiver ativo no servidor.
if (IS_STATIC) {
  api('/site/settings')
    .then(({ data }) => {
      const off = document.querySelector('[data-payments-off]');
      const online = data.payments?.online ?? data.payments?.mercadoPago;
      if (off) off.hidden = Boolean(online);
      if (data.payments?.provider === 'infinitepay') useInfinitePay(data.store?.pixDiscountPercent);
    })
    .catch(() => {});
}
