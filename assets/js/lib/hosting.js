// Hospedagem CAVAX: planos (valores vindos da API), modal de contratação e "Minhas assinaturas".
// Preço, parcelas e resumo são calculados no servidor. Sem seleção automática e sem cobrança oculta:
// o cliente escolhe plano, período e forma de pagamento, lê o resumo e marca os aceites (nunca pré-marcados).
import { api, setCsrf, escapeHtml, formatBRL } from './api.js?v=fc19d30e4b';
import { cardSectionHtml, mountCard } from './card.js?v=a552fb64e0';

const ICONS = {
  server: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 7.5h.01M8 16.5h.01"/></svg>',
  layers: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
  coffee: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3c-.6 1 .6 2 0 3M12 3c-.6 1 .6 2 0 3"/></svg>'
};
Object.assign(ICONS, {
  calendar: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  star: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
  pix: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 2.8 3.4 3.4-3.4 3.4-3.4-3.4zM12 14.4l3.4 3.4-3.4 3.4-3.4-3.4zM2.8 12l3.4-3.4 3.4 3.4-3.4 3.4zM14.4 12l3.4-3.4 3.4 3.4-3.4 3.4z"/></svg>',
  card: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/></svg>'
});

/** Inclinação 3D leve do resumo seguindo o cursor (só mouse e sem "reduzir movimento"). */
function tilt(el) {
  if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateZ(6px)`;
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}

/** Opção do modal: o rádio real cobre o cartão inteiro (acessível pelo teclado e clicável em qualquer ponto). */
function tileHtml({ name, value, checked = false, required = false, icon = '', badge = '', title, main = '', sub = '' }) {
  return `<label class="host-tile"><input type="radio" name="${name}" value="${escapeHtml(value)}"${checked ? ' checked' : ''}${required ? ' required' : ''}>
    <span class="ht-face">${badge ? `<span class="ht-badge">${escapeHtml(badge)}</span>` : ''}<span class="ht-icon">${icon}</span>
    <span class="ht-title">${escapeHtml(title)}</span>${main ? `<span class="ht-main">${main}</span>` : ''}${sub ? `<span class="ht-sub">${escapeHtml(sub)}</span>` : ''}
    <span class="ht-dot" aria-hidden="true"></span></span></label>`;
}
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');
const CYCLE = { monthly: 'Mensal', annual: 'Anual' };

let catalogPromise = null;
export function loadCatalog() {
  catalogPromise ||= api('/hosting/plans').then((r) => r.data);
  return catalogPromise;
}

async function session() {
  try {
    const { data } = await api('/customers/me');
    if (data.csrfToken) setCsrf(data.csrfToken);
    return data.customer || null;
  } catch {
    return null;
  }
}

/** Card de um plano. `cycle` = monthly | annual. */
export function planCardHtml(p, cycle, { salesEnabled }) {
  const annual = cycle === 'annual';
  const inst = p.annualInstallments.length > 1 ? p.annualInstallments.at(-1) : null;
  return `<article class="host-plan${p.highlight ? ' is-highlight' : ''}" data-plan="${escapeHtml(p.slug)}">
    ${p.highlight ? '<span class="host-badge">Mais completo</span>' : ''}
    <div class="host-plan-head">${ICONS[p.icon] || ICONS.server}<h3>${escapeHtml(p.name)}</h3></div>
    <p class="host-price">${annual ? `<strong>${formatBRL(p.annualCents)}</strong><span>/ano</span>` : `<strong>${formatBRL(p.monthlyCents)}</strong><span>/mês</span>`}</p>
    <p class="host-price-note">${annual ? `Pagamento integral do ano · economia de <strong>${formatBRL(p.annualSavingsCents)}</strong> em relação a 12 meses no mensal${inst ? ` · no cartão em até ${inst.installments}x${inst.interestFree ? ' sem juros' : ' (com juros, total informado antes de pagar)'}` : ''}` : `ou ${formatBRL(p.annualCents)}/ano (economize ${formatBRL(p.annualSavingsCents)})`}</p>
    <ul class="host-features">${p.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
    <button class="btn ${p.highlight ? 'btn-primary' : 'btn-outline'}" type="button" data-subscribe="${escapeHtml(p.slug)}"${salesEnabled ? '' : ' disabled aria-describedby="hostSoon"'}>${salesEnabled ? `Contratar ${escapeHtml(p.name)}` : 'Em breve'}</button>
  </article>`;
}

// ------------------------------------------------------------------------------- modal de contratação
let dialog = null;
function ensureDialog() {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'host-dialog';
  dialog.setAttribute('aria-labelledby', 'hostDialogTitle');
  document.body.append(dialog);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
  });
  return dialog;
}

/**
 * Abre a contratação. checkoutRef = código do pedido do projeto (oferta no checkout): pagamentos SEPARADOS.
 */
export async function openSubscribe({ plan, cycle = 'monthly', checkoutRef = null, opener = document.activeElement } = {}) {
  const d = ensureDialog();
  d.innerHTML = '<div class="host-dialog-box"><p class="loading">Carregando…</p></div>';
  d.showModal();
  d.addEventListener('close', () => opener?.focus?.(), { once: true });
  const [catalog, customer] = await Promise.all([loadCatalog(), session()]);
  const box = d.querySelector('.host-dialog-box');
  const head = `<div class="host-dialog-head"><h2 id="hostDialogTitle">Contratar hospedagem</h2><button class="host-close" type="button" data-close aria-label="Fechar">×</button></div>`;
  if (!catalog.salesEnabled) {
    box.innerHTML = `${head}<p>A contratação de hospedagem ainda não está liberada. Fale com a equipe pelo WhatsApp para saber mais.</p>`;
    return;
  }
  if (!customer) {
    box.innerHTML = `${head}<p>Para contratar, entre na sua conta (ou crie uma em 1 minuto). Assim você acompanha pagamentos, vencimentos e o cancelamento em "Minhas assinaturas".</p><p><a class="btn btn-primary" href="/conta/">Entrar ou criar conta</a></p>`;
    return;
  }
  const plans = catalog.plans.filter((p) => p.status === 'published');
  const m = catalog.conditions.methods;
  box.innerHTML = `${head}
    ${checkoutRef ? `<p class="host-two-pay" role="note"><strong>São dois pagamentos separados:</strong> o do projeto (pedido ${escapeHtml(checkoutRef)}) e o da hospedagem. Um não depende do outro; contratar a hospedagem é opcional.</p>` : ''}
    <form class="host-form" novalidate>
      <fieldset><legend>Plano</legend><div class="host-tiles host-tiles-plans">${plans.map((p) => tileHtml({ name: 'plan', value: p.slug, checked: p.slug === plan, required: true, icon: ICONS[p.icon] || ICONS.server, badge: p.highlight ? 'Mais completo' : '', title: p.name, main: `${formatBRL(p.monthlyCents)}<small>/mês</small>`, sub: `ou ${formatBRL(p.annualCents)}/ano` })).join('')}</div></fieldset>
      <fieldset><legend>Período</legend><div class="host-tiles host-tiles-2">
        ${tileHtml({ name: 'cycle', value: 'monthly', checked: cycle === 'monthly', icon: ICONS.calendar, title: 'Mensal', sub: 'Vale 30 dias por pagamento' })}
        ${tileHtml({ name: 'cycle', value: 'annual', checked: cycle === 'annual', icon: ICONS.star, badge: 'Economia', title: 'Anual', sub: 'Valor integral do ano' })}</div></fieldset>
      <fieldset><legend>Forma de pagamento</legend><div class="host-tiles host-tiles-2">
        ${tileHtml({ name: 'method', value: 'pix', checked: true, icon: ICONS.pix, title: 'Pix', sub: 'Confirmação na hora' })}
        ${tileHtml({ name: 'method', value: 'card', icon: ICONS.card, title: 'Cartão de crédito', sub: 'Campos seguros do Mercado Pago' })}</div>
        <p class="host-note" data-method-note></p></fieldset>
      <div class="host-summary" data-summary aria-live="polite"></div>
      <label class="host-check"><input type="checkbox" name="acceptTerms" required><span class="host-check-box" aria-hidden="true"></span><span>Li e aceito as <a href="/hospedagem/#condicoes" target="_blank" rel="noopener">condições da hospedagem<span class="sr-only"> (abre em nova aba)</span></a> e os <a href="/termos-de-compra/" target="_blank" rel="noopener">termos de compra<span class="sr-only"> (abre em nova aba)</span></a>.</span></label>
      <label class="host-check" data-recurring hidden><input type="checkbox" name="acceptRecurring"><span class="host-check-box" aria-hidden="true"></span><span>Autorizo a cobrança <strong>automática e mensal</strong> no meu cartão pelo Mercado Pago, no valor informado acima, até eu cancelar.</span></label>
      <div class="host-submit"><button class="btn btn-primary" type="submit">Confirmar contratação</button>
      <p class="form-status" role="status" aria-live="polite"></p></div>
    </form>
    <div data-pay></div>`;
  const form = box.querySelector('form');
  const status = form.querySelector('.form-status');
  const val = (n) => form.querySelector(`[name="${n}"]:checked`)?.value;
  let quote = null;
  const refresh = async () => {
    const cyc = val('cycle');
    const cardOk = cyc === 'annual' ? m.annual.card : m.monthly.card;
    const cardInput = form.querySelector('[name="method"][value="card"]');
    cardInput.disabled = !cardOk;
    if (!cardOk && cardInput.checked) form.querySelector('[name="method"][value="pix"]').checked = true;
    form.querySelector('[data-method-note]').textContent = cyc === 'monthly' ? (m.monthly.card ? catalog.conditions.pixMonthlyNote : `${catalog.conditions.cardRecurringNote} ${catalog.conditions.pixMonthlyNote}`) : catalog.conditions.annualNote;
    const recurring = cyc === 'monthly' && val('method') === 'card';
    form.querySelector('[data-recurring]').hidden = !recurring;
    if (!val('plan')) {
      form.querySelector('[data-summary]').innerHTML = '<p class="hs-empty">Escolha um plano para ver o resumo e o valor.</p>';
      return;
    }
    try {
      ({ data: quote } = await api('/hosting/quote', { method: 'POST', body: { plan: val('plan'), cycle: cyc, method: val('method') } }));
      const opt = quote.options.length > 1 ? `<p class="hs-text">No cartão: ${quote.options.map((o) => `${o.installments}x de ${formatBRL(o.installmentCents)}${o.interestFree ? '' : ` (total ${formatBRL(o.totalCents)})`}`).join(' · ')}. Parcelas são só deste pagamento anual.</p>` : '';
      form.querySelector('[data-summary]').innerHTML = `<div class="hs-top"><span class="hs-label">${escapeHtml(quote.plan.name)} · ${CYCLE[cyc]} · ${val('method') === 'pix' ? 'Pix' : 'Cartão'}</span>
        <p class="host-total">${formatBRL(quote.amountCents)} <span>${cyc === 'annual' ? 'por ano' : 'por mês'}</span></p></div>
        <p class="hs-text">${escapeHtml(quote.summary)}</p>${opt}
        <p class="hs-fine">Vigência: ${escapeHtml(quote.periodLabel)}. Sem pagamento após o vencimento, a hospedagem é suspensa depois de ${quote.graceDays} dias (os dados não são apagados). Cancelamento a qualquer momento em Minha conta; arrependimento em até ${quote.withdrawalDays} dias do primeiro pagamento.</p>`;
    } catch (error) {
      form.querySelector('[data-summary]').textContent = error.message;
    }
  };
  form.addEventListener('change', refresh);
  tilt(form.querySelector('[data-summary]'));
  await refresh();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!val('plan')) return void (status.textContent = 'Escolha um plano.');
    if (!form.acceptTerms.checked) return void (status.textContent = 'Para continuar, leia e aceite as condições.');
    const recurring = val('cycle') === 'monthly' && val('method') === 'card';
    if (recurring && !form.acceptRecurring.checked) return void (status.textContent = 'Autorize a cobrança mensal automática para continuar.');
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status.textContent = 'Criando a contratação…';
    try {
      const { data: sub } = await api('/hosting/subscriptions', { method: 'POST', body: { plan: val('plan'), cycle: val('cycle'), method: val('method'), checkoutRef: checkoutRef || undefined, acceptTerms: true, acceptRecurring: recurring || undefined, termsVersion: quote?.termsVersion || catalog.conditions.termsVersion } });
      form.hidden = true;
      showPayment(box.querySelector('[data-pay]'), sub, { checkoutRef });
    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
    }
    return undefined;
  });
}

/** Mostra o pagamento da fatura em aberto (Pix com QR + copia e cola, ou formulário seguro do cartão). */
function showPayment(root, sub, { checkoutRef } = {}) {
  const code = sub.code;
  const base = `/customers/me/subscriptions/${encodeURIComponent(code)}`;
  if (sub.method === 'pix') {
    const pix = sub.pix;
    root.innerHTML = `<section class="host-pix" aria-labelledby="hostPixTitle"><h3 id="hostPixTitle">Pague com Pix — ${formatBRL(sub.openInvoice?.amountCents ?? sub.amountCents)}</h3>
      ${pix ? `${pix.qrCodeImage ? `<img class="pix-qr" src="${pix.qrCodeImage}" alt="QR Code Pix" width="220" height="220">` : ''}
      <label class="field"><span>Pix copia e cola</span><textarea readonly rows="3" data-pix-code>${escapeHtml(pix.qrCode)}</textarea></label>
      <button class="btn btn-outline" type="button" data-copy>Copiar código</button>
      <p class="muted-line">Válido até ${new Date(pix.expiresAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}. A hospedagem é ativada quando o Mercado Pago confirmar o pagamento (Pix pendente não ativa).</p>` : '<p>Não foi possível gerar o Pix agora. Tente de novo em "Minhas assinaturas".</p>'}
      <p class="form-status" role="status" aria-live="polite" data-pay-status></p>
      <p><button class="btn btn-primary" type="button" data-check>Já paguei — verificar</button> <a class="text-link" href="/conta/#assinaturas">Minhas assinaturas</a></p>
      ${checkoutRef ? '<p class="muted-line">O pagamento do projeto continua na página do pedido, separado deste.</p>' : ''}</section>`;
    root.querySelector('[data-copy]')?.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(root.querySelector('[data-pix-code]').value).catch(() => null);
      root.querySelector('[data-pay-status]').textContent = 'Código copiado.';
    });
    root.querySelector('[data-check]').addEventListener('click', async () => {
      const { data } = await api(base);
      root.querySelector('[data-pay-status]').textContent = data.status === 'active' ? 'Pagamento confirmado! Sua hospedagem entrou em configuração.' : 'Ainda aguardando a confirmação do Mercado Pago. Pode levar alguns instantes.';
    });
    return;
  }
  root.innerHTML = cardSectionHtml({ code });
  mountCard(root, {
    code,
    optionsPath: `${base}/card-options`,
    payPath: `${base}/card`,
    submitLabel: sub.cycle === 'monthly' ? 'Autorizar assinatura no cartão' : 'Pagar com cartão',
    onDone: (data) => {
      root.insertAdjacentHTML('beforeend', `<p class="notice">${escapeHtml(data.message)} <a class="text-link" href="/conta/#assinaturas">Minhas assinaturas</a></p>`);
    }
  });
}

// ------------------------------------------------------------------------------- Minhas assinaturas
const PILL = { active: 'ok', pending_payment: 'warn', past_due: 'warn', suspended: 'bad', cancel_at_period_end: 'warn', refunded: 'bad' };

function subCard(s) {
  const next = s.nextCharge ? `${s.nextCharge.automatic ? 'Próxima cobrança automática' : 'Vencimento'}: ${fmtDate(s.nextCharge.at)} · ${formatBRL(s.nextCharge.amountCents)}` : '';
  const canRenew = s.renewal === 'manual' && ['active', 'past_due', 'suspended', 'cancel_at_period_end'].includes(s.status);
  const live = ['active', 'past_due', 'cancel_at_period_end', 'suspended'].includes(s.status);
  return `<article class="host-sub" data-sub="${escapeHtml(s.code)}">
    <header><h3>${escapeHtml(s.plan.name)} <small>${escapeHtml(s.cycleLabel)} · ${escapeHtml(s.methodLabel)}${s.maskedCard ? ` (${escapeHtml(s.maskedCard)})` : ''}</small></h3>
      <span class="status-pill ${PILL[s.status] || ''}">${escapeHtml(s.statusLabel)}</span></header>
    <dl class="host-sub-data">
      <div><dt>Valor</dt><dd>${formatBRL(s.amountCents)} ${s.cycle === 'annual' ? '/ano' : '/mês'}</dd></div>
      <div><dt>Vigência</dt><dd>${s.periodStart ? `${fmtDate(s.periodStart)} a ${fmtDate(s.periodEnd)}` : 'Aguardando pagamento'}</dd></div>
      <div><dt>Situação técnica</dt><dd>${escapeHtml(s.provisioningLabel)}</dd></div>
      <div><dt>Renovação</dt><dd>${s.renewal === 'automatic' ? 'Automática no cartão' : 'Manual (você paga cada período)'}</dd></div>
      ${s.domain ? `<div><dt>Domínio grátis</dt><dd>${s.domain.domain ? escapeHtml(s.domain.domain) : 'Disponível para escolher'} (${escapeHtml(s.domain.status)})</dd></div>` : ''}
    </dl>
    ${next ? `<p class="muted-line">${escapeHtml(next)}</p>` : ''}
    ${s.pendingPlanChange ? `<p class="muted-line">Mudança para ${escapeHtml(s.pendingPlanChange.name)} (${formatBRL(s.pendingPlanChange.amountCents)}) no próximo ciclo.</p>` : ''}
    <div class="host-sub-actions">
      ${s.openInvoice || (canRenew && s.method === 'pix') ? `<button class="btn btn-primary btn-small" type="button" data-act="pix">${s.status === 'pending_payment' ? 'Pagar com Pix' : 'Renovar com Pix'}</button>` : ''}
      ${s.method === 'card' && (s.status === 'pending_payment' || (s.cycle === 'annual' && canRenew)) ? `<button class="btn btn-primary btn-small" type="button" data-act="card">${s.status === 'pending_payment' ? 'Pagar com cartão' : 'Renovar no cartão'}</button>` : ''}
      ${s.renewal === 'automatic' && live ? '<button class="btn btn-outline btn-small" type="button" data-act="card-update">Atualizar cartão</button>' : ''}
      ${['active', 'past_due', 'cancel_at_period_end'].includes(s.status) && s.status !== 'cancel_at_period_end' ? '<button class="btn btn-outline btn-small" type="button" data-act="plan">Mudar de plano</button>' : ''}
      ${s.domain?.status === 'eligible' ? '<button class="btn btn-outline btn-small" type="button" data-act="domain">Escolher domínio</button>' : ''}
      ${!['canceled', 'expired', 'refunded', 'cancel_at_period_end'].includes(s.status) ? `<button class="btn btn-outline btn-small" type="button" data-act="cancel">${s.status === 'pending_payment' ? 'Desistir' : 'Cancelar renovação'}</button>` : ''}
    </div>
    <div class="host-sub-panel" data-panel-area></div>
    ${s.invoices.length ? `<details><summary>Faturas e histórico</summary><ul class="host-invoices">${s.invoices.map((i) => `<li>${escapeHtml(i.code)} · ${formatBRL(i.amountCents)} · ${escapeHtml(i.statusLabel)}${i.paidAt ? ` em ${fmtDate(i.paidAt)}` : ''}</li>`).join('')}</ul>
      <ul class="host-invoices">${s.history.map((h) => `<li>${fmtDate(h.at)} · ${escapeHtml(h.label || h.type)}</li>`).join('')}</ul></details>` : ''}
  </article>`;
}

export async function mountSubscriptions(root) {
  root.innerHTML = '<p class="loading">Carregando…</p>';
  await session();
  let list;
  try {
    ({ data: list } = await api('/customers/me/subscriptions'));
  } catch (error) {
    root.innerHTML = `<p class="form-status error">${escapeHtml(error.message)}</p>`;
    return;
  }
  if (!list.length) {
    root.innerHTML = '<div class="empty-state"><p>Você ainda não tem hospedagem contratada.</p><a class="btn btn-outline" href="/hospedagem/">Conhecer os planos</a></div>';
    return;
  }
  root.innerHTML = list.map(subCard).join('');
  root.querySelectorAll('[data-sub]').forEach((card) => {
    const sub = list.find((x) => x.code === card.dataset.sub);
    const area = card.querySelector('[data-panel-area]');
    const base = `/customers/me/subscriptions/${encodeURIComponent(sub.code)}`;
    const msg = (text, type = '') => (area.innerHTML = `<p class="form-status ${type}" role="status">${escapeHtml(text)}</p>`);
    card.addEventListener('click', async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (!act) return;
      try {
        if (act === 'pix') {
          const { data } = await api(`${base}/pix`, { method: 'POST', body: {} });
          showPayment(area, { ...data.subscription, pix: data.pix });
        } else if (act === 'card') {
          if (sub.status !== 'pending_payment') await api(`${base}/renew-card`, { method: 'POST', body: {} });
          showPayment(area, sub);
        } else if (act === 'card-update') {
          area.innerHTML = cardSectionHtml({ code: sub.code });
          mountCard(area, { code: sub.code, optionsPath: `${base}/card-options`, payPath: `${base}/card-update`, submitLabel: 'Salvar novo cartão', onDone: () => null });
        } else if (act === 'cancel') {
          area.innerHTML = `<form class="host-cancel"><p>${sub.status === 'pending_payment' ? 'Desistir desta contratação? Nada foi cobrado.' : `Sem novas cobranças. A hospedagem continua ativa até ${fmtDate(sub.periodEnd)}. Precisa dos seus arquivos? Peça a exportação ao suporte antes do fim.`}</p>
            <label class="field"><span>Motivo (opcional)</span><input name="reason" maxlength="300"></label>
            ${sub.status !== 'pending_payment' ? '<label class="check"><input type="checkbox" name="withdrawal"> Quero exercer o direito de arrependimento (reembolso, se estiver no prazo legal contado do primeiro pagamento)</label>' : ''}
            <button class="btn btn-primary btn-small" type="submit">Confirmar cancelamento</button> <button class="btn btn-outline btn-small" type="button" data-act="close">Voltar</button></form>`;
          area.querySelector('form').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const f = ev.target;
            const { data } = await api(`${base}/cancel`, { method: 'POST', body: { reason: f.reason.value || undefined, withdrawal: f.withdrawal?.checked || undefined } });
            msg(data.message, data.confirmed ? 'success' : '');
            if (data.confirmed) setTimeout(() => mountSubscriptions(root), 2500);
          });
        } else if (act === 'plan') {
          const catalog = await loadCatalog();
          const others = catalog.plans.filter((p) => p.status === 'published' && p.slug !== sub.plan.slug);
          area.innerHTML = `<form class="host-plan-change"><label class="field"><span>Novo plano</span><select name="plan">${others.map((p) => `<option value="${escapeHtml(p.slug)}">${escapeHtml(p.name)}</option>`).join('')}</select></label>
            <button class="btn btn-outline btn-small" type="submit">Ver condições</button><div data-preview></div></form>`;
          const f = area.querySelector('form');
          f.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const { data } = await api(`${base}/plan-change`, { method: 'POST', body: { plan: f.plan.value } });
            f.querySelector('[data-preview]').innerHTML = `<p>${escapeHtml(data.preview.message)}</p><button class="btn btn-primary btn-small" type="button" data-confirm>Confirmar mudança</button>`;
            f.querySelector('[data-confirm]').addEventListener('click', async () => {
              await api(`${base}/plan-change`, { method: 'POST', body: { plan: f.plan.value, confirm: true } });
              mountSubscriptions(root);
            });
          });
        } else if (act === 'domain') {
          area.innerHTML = '<form class="host-domain"><label class="field"><span>Domínio desejado</span><input name="domain" required maxlength="80" placeholder="minhaempresa.com.br" autocapitalize="none" spellcheck="false"></label><button class="btn btn-primary btn-small" type="submit">Pedir domínio</button></form>';
          area.querySelector('form').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            try {
              const { data } = await api(`${base}/domain`, { method: 'POST', body: { domain: ev.target.domain.value } });
              msg(data.message, 'success');
            } catch (error) {
              msg(error.details?.[0]?.message || error.message, 'error');
            }
          });
        } else if (act === 'close') {
          area.innerHTML = '';
        }
      } catch (error) {
        msg(error.message, 'error');
      }
    });
  });
}

// ------------------------------------------------------------------------------- oferta no checkout
const OFFER_KEY = 'cavax-host-offer';
const offerText = (fromCents) => `Complete seu projeto — Hospedagem a partir de ${formatBRL(fromCents)}/mês.`;

/** Card não intrusivo no checkout. Nada é adicionado ao pedido: só lembra de mostrar a oferta depois. */
export async function mountCheckoutOffer(root) {
  let catalog;
  try {
    catalog = await loadCatalog();
  } catch {
    return;
  }
  if (!catalog.upsell?.enabled || !Number.isFinite(catalog.upsell.fromCents)) return;
  const domain = catalog.conditions.domain?.enabled ? ' Ganhe 1 ano de domínio grátis.' : '';
  root.innerHTML = `<aside class="host-offer" aria-labelledby="hostOfferTitle"><div>${ICONS.server}</div><div><p id="hostOfferTitle"><strong>${escapeHtml(offerText(catalog.upsell.fromCents))}</strong>${escapeHtml(domain)}</p>
    <p class="muted-line">Para projetos de sites e sistemas. Opcional e cobrado à parte: seu pedido segue normalmente e a hospedagem pode ser escolhida logo depois, na página do pedido.</p>
    <label class="check"><input type="checkbox" data-offer> Quero ver as opções de hospedagem depois de confirmar o pedido</label></div></aside>`;
  root.hidden = false;
  const box = root.querySelector('[data-offer]');
  try {
    box.checked = sessionStorage.getItem(OFFER_KEY) === '1';
  } catch {
    /* sem storage */
  }
  box.addEventListener('change', () => {
    try {
      if (box.checked) sessionStorage.setItem(OFFER_KEY, '1');
      else sessionStorage.removeItem(OFFER_KEY);
    } catch {
      /* sem storage */
    }
  });
}

/**
 * Página do pedido: oferta de hospedagem vinculada ao pedido (projeto elegível) e estado dos dois pagamentos.
 * Abre o modal automaticamente só se o cliente pediu no checkout (uma vez).
 */
export async function mountOrderOffer(root, order) {
  const eligible = order.items?.some((i) => i.contract) && order.status !== 'cancelado';
  if (!eligible) return;
  let catalog;
  let subs = [];
  try {
    catalog = await loadCatalog();
    if (await session()) subs = (await api('/customers/me/subscriptions')).data.filter((s) => s.checkoutRef === order.code && !['canceled', 'expired'].includes(s.status));
  } catch {
    return;
  }
  if (subs.length) {
    const s = subs[0];
    root.innerHTML = `<section class="host-offer" aria-labelledby="hostLinkedTitle"><div>${ICONS.server}</div><div><h2 id="hostLinkedTitle">Hospedagem ${escapeHtml(s.plan.name)} (${escapeHtml(s.cycleLabel)})</h2>
      <p>Pagamento do projeto: <strong>${escapeHtml(order.paymentLabel)}</strong> · Pagamento da hospedagem: <strong>${escapeHtml(s.statusLabel)}</strong></p>
      ${s.domain ? `<p class="muted-line">Domínio grátis: ${escapeHtml(s.domain.status === 'eligible' ? 'liberado — escolha em Minhas assinaturas' : s.domain.status)}</p>` : catalog.conditions.domain?.enabled ? '<p class="muted-line">O domínio grátis é liberado quando os dois pagamentos forem confirmados.</p>' : ''}
      <a class="btn btn-outline btn-small" href="/conta/#assinaturas">${s.status === 'pending_payment' ? 'Concluir pagamento da hospedagem' : 'Ver em Minhas assinaturas'}</a></div></section>`;
    root.hidden = false;
    return;
  }
  if (!catalog.upsell?.enabled) return;
  const domain = catalog.conditions.domain?.enabled ? ' Ganhe 1 ano de domínio grátis.' : '';
  root.innerHTML = `<aside class="host-offer" aria-labelledby="hostOfferTitle"><div>${ICONS.server}</div><div><p id="hostOfferTitle"><strong>${escapeHtml(offerText(catalog.upsell.fromCents))}</strong>${escapeHtml(domain)}</p>
    <p class="muted-line">Opcional e com pagamento separado do projeto.</p><button class="btn btn-outline btn-small" type="button" data-open-host>Ver planos de hospedagem</button></div></aside>`;
  root.hidden = false;
  const btn = root.querySelector('[data-open-host]');
  btn.addEventListener('click', () => openSubscribe({ plan: catalog.plans.find((p) => p.highlight)?.slug, checkoutRef: order.code, opener: btn }));
  let wants = false;
  try {
    wants = sessionStorage.getItem(OFFER_KEY) === '1';
    sessionStorage.removeItem(OFFER_KEY);
  } catch {
    /* sem storage */
  }
  if (wants) openSubscribe({ checkoutRef: order.code, opener: btn });
}
