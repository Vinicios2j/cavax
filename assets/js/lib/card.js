// Pagamento com cartão no próprio site (Mercado Pago — Checkout Transparente, campos seguros).
//
// Número, validade e código de segurança são digitados em CAMPOS SEGUROS do Mercado Pago (iframes do próprio
// Mercado Pago, carregados pelo SDK oficial). Esses dados vão direto para o Mercado Pago, que devolve um TOKEN
// de uso único. Só o token (mais bandeira, parcelas e CPF do titular) é enviado à API da CAVAX.
// Nada do cartão passa pela CAVAX nem é guardado, nem no navegador.
// O valor de cada parcela vem da API da CAVAX (calculado no servidor), nunca do navegador.
import { api, escapeHtml, formatBRL } from './api.js?v=fc19d30e4b';

const SDK_URL = 'https://sdk.mercadopago.com/js/v2';

function loadSdk() {
  if (window.MercadoPago) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SDK_URL;
    s.async = true;
    s.onload = () => (window.MercadoPago ? resolve() : reject(new Error('SDK indisponível')));
    s.onerror = () => reject(new Error('Não foi possível carregar o formulário seguro do Mercado Pago.'));
    document.head.appendChild(s);
  });
}

const optionLabel = (o) =>
  o.interestFree
    ? `${o.installments}x de ${formatBRL(o.installmentCents)} sem juros${o.installments === 1 ? ' (à vista)' : ''}`
    : `${o.installments}x de ${formatBRL(o.installmentCents)} — total ${formatBRL(o.totalCents)} (juros de ${String(o.ratePercent).replace('.', ',')}% ao mês)`;

/** HTML da seção do cartão (os campos seguros são montados depois, dentro dos <div>). */
export function cardSectionHtml(order) {
  return `<section class="card-pay" aria-labelledby="cardPayTitle" data-card-pay data-code="${escapeHtml(order.code)}">
    <h2 id="cardPayTitle">Pagar com cartão de crédito</h2>
    <p class="card-safe" role="note"><svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
      <span><strong>Seus dados de cartão não ficam com a CAVAX.</strong> Número, validade e código de segurança são digitados em campos seguros do Mercado Pago e enviados diretamente a ele, com criptografia. A CAVAX não recebe, não vê e não guarda nenhum dado do cartão, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e o padrão de segurança de cartões PCI DSS.</span></p>
    <form class="card-form" data-card-form novalidate>
      <div class="field"><label id="cardNumberLabel">Número do cartão</label><div class="mp-field" id="cardNumberField" aria-labelledby="cardNumberLabel"></div></div>
      <div class="card-row">
        <div class="field"><label id="cardExpiryLabel">Validade</label><div class="mp-field" id="cardExpiryField" aria-labelledby="cardExpiryLabel"></div></div>
        <div class="field"><label id="cardCvvLabel">Código de segurança</label><div class="mp-field" id="cardCvvField" aria-labelledby="cardCvvLabel"></div></div>
      </div>
      <div class="field"><label for="cardHolder">Nome impresso no cartão</label><input id="cardHolder" name="cardHolder" autocomplete="cc-name" maxlength="80" required></div>
      <div class="field"><label for="cardDocument">CPF do titular do cartão</label><input id="cardDocument" name="cardDocument" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" required></div>
      <div class="field"><label for="cardInstallments">Parcelas</label><select id="cardInstallments" name="installments" required><option value="">Carregando…</option></select>
        <p class="muted-line" data-card-total aria-live="polite"></p></div>
      <p class="muted-line" data-card-brand aria-live="polite"></p>
      <button class="btn btn-primary" type="submit" disabled>Pagar com cartão</button>
      <p class="form-status" role="status" aria-live="polite"></p>
    </form>
  </section>`;
}

/** Monta os campos seguros e liga o pagamento. onPaid() é chamado quando o pagamento é aprovado ou fica em análise. */
export async function mountCard(root, { code, token, onDone, optionsPath, payPath, submitLabel }) {
  const form = root.querySelector('[data-card-form]');
  if (!form) return;
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');
  const select = form.querySelector('#cardInstallments');
  const totalEl = form.querySelector('[data-card-total]');
  const brandEl = form.querySelector('[data-card-brand]');
  const qs = token ? `?t=${encodeURIComponent(token)}` : '';
  const setStatus = (text, type = '') => {
    status.textContent = text;
    status.className = `form-status${type ? ` ${type}` : ''}`;
  };

  let opts;
  try {
    ({ data: opts } = await api(optionsPath || `/orders/${encodeURIComponent(code)}/card-options${qs}`));
    await loadSdk();
  } catch (error) {
    setStatus(error.message || 'Pagamento com cartão indisponível agora. Use o PIX.', 'error');
    return;
  }

  select.innerHTML = opts.options.map((o) => `<option value="${o.installments}">${escapeHtml(optionLabel(o))}</option>`).join('');
  const showTotal = () => {
    const o = opts.options.find((x) => String(x.installments) === select.value);
    totalEl.textContent = o ? `Total no cartão: ${formatBRL(o.totalCents)}${o.interestFree ? '' : ` (inclui ${formatBRL(o.interestCents)} de juros do parcelamento)`}` : '';
  };
  select.addEventListener('change', showTotal);
  showTotal();
  if (submitLabel) button.textContent = submitLabel;
  if (opts.recurring) totalEl.textContent = `Cobrança automática de ${formatBRL(opts.amountCents)} por mês, até você cancelar.`;

  const mp = new window.MercadoPago(opts.publicKey, { locale: 'pt-BR', advancedFraudPrevention: false, trackingDisabled: true });
  const style = { color: '#f4efe4', placeholderColor: '#8e897d', fontSize: '16px' };
  const cardNumber = mp.fields.create('cardNumber', { placeholder: '0000 0000 0000 0000', style }).mount('cardNumberField');
  mp.fields.create('expirationDate', { placeholder: 'MM/AA', style }).mount('cardExpiryField');
  mp.fields.create('securityCode', { placeholder: 'CVV', style }).mount('cardCvvField');

  let method = null;
  let issuerId = null;
  cardNumber.on('binChange', async ({ bin } = {}) => {
    method = null;
    issuerId = null;
    brandEl.textContent = '';
    button.disabled = true;
    if (!bin) return;
    try {
      const { results } = await mp.getPaymentMethods({ bin });
      method = results?.[0] || null;
      if (!method) return void (brandEl.textContent = 'Cartão não reconhecido.');
      issuerId = method.issuer?.id || null;
      if (!issuerId && method.additional_info_needed?.includes('issuer_id')) {
        const issuers = await mp.getIssuers({ paymentMethodId: method.id, bin });
        issuerId = issuers?.[0]?.id || null;
      }
      const debit = method.payment_type_id !== 'credit_card';
      brandEl.textContent = `Cartão ${method.name || method.id}${debit ? ' (débito: só à vista)' : ''}`;
      if (debit) select.value = '1';
      [...select.options].forEach((o) => {
        o.disabled = debit && o.value !== '1';
      });
      showTotal();
      button.disabled = false;
    } catch {
      brandEl.textContent = 'Não foi possível identificar o cartão. Confira o número.';
    }
  });

  const doc = form.querySelector('#cardDocument');
  doc.addEventListener('input', () => {
    const d = doc.value.replace(/\D/g, '').slice(0, 11);
    doc.value = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  });

  let busy = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    const holder = form.cardHolder.value.trim();
    const cpf = doc.value.replace(/\D/g, '');
    if (!method) return setStatus('Digite o número do cartão.', 'error');
    if (holder.length < 3) return setStatus('Informe o nome impresso no cartão.', 'error');
    if (cpf.length !== 11) return setStatus('Informe o CPF do titular do cartão.', 'error');
    busy = true;
    button.disabled = true;
    setStatus('Processando o pagamento com segurança…');
    try {
      // O token é criado pelo Mercado Pago a partir dos campos seguros; os dados do cartão não passam por aqui.
      const cardToken = await mp.fields.createCardToken({ cardholderName: holder, identificationType: 'CPF', identificationNumber: cpf });
      const { data } = await api(payPath || `/orders/${encodeURIComponent(code)}/card`, {
        method: 'POST',
        body: { t: payPath ? undefined : token || undefined, token: cardToken.id, paymentMethodId: method.id, issuerId: issuerId ? String(issuerId) : null, installments: Number(select.value), document: cpf }
      });
      if (data.status === 'aprovado' || data.status === 'em_analise' || data.status === 'pendente') {
        setStatus(data.message, data.status === 'aprovado' ? 'success' : '');
        onDone?.(data);
        return;
      }
      setStatus(data.message || 'Pagamento recusado. Tente outro cartão ou pague no PIX.', 'error');
    } catch (error) {
      setStatus(error.message || 'Não foi possível concluir o pagamento. Confira os dados do cartão.', 'error');
    } finally {
      busy = false;
      button.disabled = !method;
    }
    return undefined;
  });
}
