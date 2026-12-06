// Formas de pagamento na página do produto (InfinitePay).
// A InfinitePay não tem consulta pública de parcelas: o cliente vê parcelas e juros na página de pagamento dela.
// Por isso aqui NÃO aparecem valores de parcela — só as formas aceitas e o máximo (dados da API da CAVAX).
import { api } from './api.js';

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

export async function mountInstallments(box) {
  const slug = box.dataset.slug;
  if (box.dataset.enabled === 'false') {
    box.replaceChildren(el('p', { class: 'inst-note' }, 'Este produto não tem parcelamento: pagamento à vista no cartão ou no Pix.'));
    return;
  }
  let data;
  try {
    ({ data } = await api(`/products/${encodeURIComponent(slug)}/installments`));
  } catch {
    data = { maxInstallments: 12 };
  }
  if (data.enabled === false) {
    box.replaceChildren(el('p', { class: 'inst-note' }, 'Este produto não tem parcelamento: pagamento à vista no cartão ou no Pix.'));
    return;
  }
  const max = Number(data.maxInstallments) || 12;
  box.replaceChildren(
    el('h2', { class: 'inst-title' }, 'Formas de pagamento'),
    el('p', { class: 'inst-note' }, `Pix ou cartão em até ${max}x pela InfinitePay. Os valores das parcelas e eventuais juros são mostrados na página de pagamento da InfinitePay, conforme o seu cartão.`)
  );
}
