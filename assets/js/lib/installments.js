// Simulador de parcelamento da página do produto.
// A tabela vem da API da CAVAX: as condições que a CAVAX cadastrou no produto (sem juros até N parcelas e juros ao
// mês acima disso), calculadas no servidor. É exatamente o que será cobrado no cartão — nada é inventado aqui.
import { api } from './api.js?v=fc19d30e4b';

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
  box.replaceChildren(el('p', { class: 'inst-loading' }, 'Carregando condições de parcelamento…'));
  let data;
  try {
    ({ data } = await api(`/products/${encodeURIComponent(slug)}/installments`));
  } catch {
    data = { available: false };
  }
  const title = el('h2', { class: 'inst-title' }, 'Formas de pagamento');
  if (data.enabled === false || !data.available || !data.options?.length) {
    box.replaceChildren(title, el('p', { class: 'inst-note' }, 'PIX ou cartão de crédito à vista. Os dados do cartão são digitados em campos seguros do Mercado Pago.'));
    return;
  }

  const id = `inst-${Math.random().toString(36).slice(2, 7)}`;
  const label = el('label', { for: id }, 'Simular parcelamento no cartão');
  const select = el('select', { id, 'aria-describedby': `${id}-out ${id}-note` });
  for (const o of data.options) {
    select.append(el('option', { value: String(o.installments) }, `${o.installments}x de ${formatBRL(o.installmentCents)}${o.interestFree ? ' sem juros' : ' com juros'}`));
  }
  const out = el('dl', { class: 'inst-out', id: `${id}-out`, 'aria-live': 'polite' });
  const show = () => {
    const o = data.options.find((x) => String(x.installments) === select.value) || data.options[0];
    const rows = [
      ['Parcelas', `${o.installments}x de ${formatBRL(o.installmentCents)}`],
      ['Juros', o.interestFree ? 'Sem juros' : `${String(o.ratePercent).replace('.', ',')}% ao mês (${formatBRL(o.interestCents)} no total)`],
      ['Total a pagar', formatBRL(o.totalCents)]
    ];
    out.replaceChildren(...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
  };
  select.addEventListener('change', show);
  const freeMax = data.options.filter((o) => o.interestFree).at(-1);
  const highlight = el('p', { class: 'inst-highlight' }, freeMax && freeMax.installments > 1 ? `Até ${freeMax.installments}x sem juros no cartão` : `Até ${data.options.at(-1).installments}x no cartão`);
  const note = el('p', { class: 'inst-note', id: `${id}-note` }, `${data.label ? `${data.label[0].toUpperCase()}${data.label.slice(1)}. ` : ''}Valores calculados pela CAVAX e cobrados exatamente assim no cartão, que você digita no site em campos seguros do Mercado Pago.`);
  box.replaceChildren(title, highlight, el('div', { class: 'field inst-field' }), out, note);
  box.querySelector('.inst-field').append(label, select);
  show();
}
