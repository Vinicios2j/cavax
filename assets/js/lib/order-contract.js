// Condições contratadas (cópia congelada no pedido) — mostradas na página do pedido.
import { escapeHtml } from './api.js';

const multiline = (v) => escapeHtml(v).replace(/\n/g, '<br>');

export function contractSectionHtml(order) {
  const items = (order.items || []).filter((i) => i.contract);
  if (!items.length) return '';
  const when = order.contractAcceptance?.acceptedAt ? new Date(order.contractAcceptance.acceptedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : null;
  return `<section class="order-contract" aria-labelledby="orderContractTitle">
    <h2 id="orderContractTitle">Condições contratadas</h2>
    <p class="muted-line">${when ? `Resumo aceito em ${escapeHtml(when)}. ` : ''}Estas são as condições registradas no momento da compra; mudanças posteriores no produto não alteram o seu pedido.</p>
    ${items
      .map(
        (i) => `<details class="oc-item"><summary>${escapeHtml(i.name)}</summary>
        ${i.contract.groups
          .map(
            (g) => `<div class="oc-group"><h3>${escapeHtml(g.title)}</h3>
            ${g.items.length ? `<dl>${g.items.map((it) => `<dt>${escapeHtml(it.label)}</dt><dd class="st-${escapeHtml(it.state)}">${it.state === 'info' ? multiline(it.value) : escapeHtml(it.value)}</dd>`).join('')}</dl>` : ''}
            ${g.stages ? `<ol>${g.stages.map((s) => `<li><strong>${escapeHtml(s.title)}</strong>${s.description ? ` — ${escapeHtml(s.description)}` : ''}</li>`).join('')}</ol>` : ''}
          </div>`
          )
          .join('')}
        ${i.contract.faq?.length ? `<div class="oc-group"><h3>Perguntas frequentes</h3>${i.contract.faq.map((q) => `<p><strong>${escapeHtml(q.question)}</strong><br>${multiline(q.answer)}</p>`).join('')}</div>` : ''}
        <p class="oc-hash">Código de verificação: <code>${escapeHtml(String(i.contract.hash).slice(0, 16))}</code></p>
      </details>`
      )
      .join('')}
    <p class="muted-line">Documentos: <a href="/termos-de-compra/">Termos de compra</a> · <a href="/trocas-e-devolucoes/">Trocas, cancelamento e reembolso</a> · <a href="/privacidade/">Privacidade</a></p>
  </section>`;
}
