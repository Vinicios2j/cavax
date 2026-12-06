// Condições contratadas (cópia congelada no pedido) — mostradas na página do pedido.
import { escapeHtml, apiUrl } from './api.js?v=fc19d30e4b';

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

const sizeLabel = (b) => (b >= 1048576 ? `${(b / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Acompanhamento do projeto: etapas, atualizações e arquivos entregues (só em pedidos de serviço). */
export function projectSectionHtml(order, token = '') {
  const p = order.project;
  if (!p) return '';
  const fileUrl = (id) => apiUrl(`/orders/${encodeURIComponent(order.code)}/files/${Number(id)}${token ? `?t=${encodeURIComponent(token)}` : ''}`);
  return `<section class="order-project" aria-labelledby="orderProjectTitle">
    <h2 id="orderProjectTitle">Acompanhamento do projeto</h2>
    <p class="op-current">Etapa atual: <strong>${escapeHtml(p.stageLabel)}</strong></p>
    ${!p.paid ? '<p class="muted-line">O projeto começa depois que o pagamento for confirmado.</p>' : ''}
    <ol class="op-steps">${p.stages.map((s) => `<li class="${s.current ? 'current' : s.done ? 'done' : ''}"${s.current ? ' aria-current="step"' : ''}>${escapeHtml(s.label)}</li>`).join('')}</ol>
    ${p.updates.length
      ? `<h3>Atualizações</h3><ul class="op-updates">${p.updates
          .map(
            (u) => `<li><time datetime="${escapeHtml(u.createdAt)}">${escapeHtml(new Date(u.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}</time>
            ${u.stageLabel ? `<strong>${escapeHtml(u.stageLabel)}</strong>` : ''}
            ${u.message ? `<p>${multiline(u.message)}</p>` : ''}
            ${u.file ? `<p><a class="op-file" href="${escapeHtml(fileUrl(u.file.id))}" target="_blank" rel="noopener">${escapeHtml(u.file.name)}</a> <small>${sizeLabel(u.file.size)}</small></p>` : ''}</li>`
          )
          .join('')}</ul>`
      : '<p class="muted-line">As atualizações e os arquivos do seu projeto aparecerão aqui.</p>'}
  </section>`;
}
