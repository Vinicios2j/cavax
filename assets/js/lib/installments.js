// Simulador de parcelamento da página do produto.
// Os valores vêm da API da CAVAX, que consulta o gateway (Mercado Pago) no servidor com as condições reais da conta
// (o navegador nunca vê credenciais). Se o Mercado Pago não responder, NÃO inventamos parcelas: só informamos
// o máximo permitido e que os valores aparecem no checkout.
import { api } from './api.js';

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

export async function mountInstallments(box, { formatBRL }) {
  const slug = box.dataset.slug;
  if (box.dataset.enabled === 'false') {
    box.replaceChildren(el('p', { class: 'inst-note' }, 'Este produto não tem parcelamento: pagamento à vista no cartão ou no PIX.'));
    return;
  }
  box.replaceChildren(el('p', { class: 'inst-loading' }, 'Consultando condições de parcelamento…'));
  let data;
  try {
    ({ data } = await api(`/products/${encodeURIComponent(slug)}/installments`));
  } catch {
    data = { available: false, maxInstallments: Number(box.dataset.max) || null };
  }
  if (data.enabled === false) {
    box.replaceChildren(el('p', { class: 'inst-note' }, 'Este produto não tem parcelamento: pagamento à vista no cartão ou no PIX.'));
    return;
  }
  const title = el('h2', { class: 'inst-title' }, 'Formas de pagamento');
  if (!data.available || !data.options?.length) {
    const max = data.maxInstallments || Number(box.dataset.max) || null;
    const note = data.provider === 'infinitepay'
      ? `Pix ou cartão em até ${max || 12}x pela InfinitePay. Os valores das parcelas e eventuais juros são mostrados na página de pagamento da InfinitePay, conforme o seu cartão.`
      : `${max ? `Parcelamento no cartão em até ${max}x pelo Mercado Pago. ` : ''}Os valores das parcelas e eventuais juros são mostrados no checkout do Mercado Pago, conforme o seu cartão.`;
    box.replaceChildren(title, el('p', { class: 'inst-note' }, note));
    return;
  }

  const id = `inst-${Math.random().toString(36).slice(2, 7)}`;
  const label = el('label', { for: id }, 'Simular parcelamento no cartão');
  const select = el('select', { id, 'aria-describedby': `${id}-out ${id}-note` });
  for (const o of data.options) {
    const opt = el('option', { value: String(o.installments) }, `${o.installments}x de ${formatBRL(o.installmentCents)}${o.interestFree ? ' sem juros' : ' com juros'}`);
    select.append(opt);
  }
  const out = el('dl', { class: 'inst-out', id: `${id}-out`, 'aria-live': 'polite' });
  const show = () => {
    const o = data.options.find((x) => String(x.installments) === select.value) || data.options[0];
    const rows = [
      ['Parcelas', `${o.installments}x de ${formatBRL(o.installmentCents)}`],
      ['Juros', o.interestFree ? 'Sem juros' : `${String(o.ratePercent).replace('.', ',')}% sobre o valor (taxa do Mercado Pago)`],
      ['Total a pagar', formatBRL(o.totalCents)]
    ];
    out.replaceChildren(...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
  };
  select.addEventListener('change', show);
  const freeMax = data.options.filter((o) => o.interestFree).at(-1);
  const highlight = el('p', { class: 'inst-highlight' }, freeMax && freeMax.installments > 1 ? `Até ${freeMax.installments}x sem juros no cartão` : `Até ${data.options.at(-1).installments}x no cartão`);
  const note = el(
    'p',
    { class: 'inst-note', id: `${id}-note` },
    `Simulação com as condições atuais da CAVAX no Mercado Pago para cartão ${data.brand}. Parcelas e juros podem variar conforme o cartão e o banco e são confirmados no checkout do Mercado Pago.`
  );
  box.replaceChildren(title, highlight, el('div', { class: 'field inst-field' }), out, note);
  box.querySelector('.inst-field').append(label, select);
  show();
}
