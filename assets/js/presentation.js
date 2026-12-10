// Central de apresentação comercial (/apresentacao/): ferramenta do representante em reuniões presenciais.
// - Nada é inventado aqui: preços, parcelas, hospedagem e portfólio vêm da API pública da CAVAX no momento da
//   consulta; as demonstrações são os modelos do simulador (empresas fictícias, sempre identificadas).
// - Não envia nada sozinho: o formulário de orçamento é o mesmo da página inicial (tratado em main.js).
// - O segmento escolhido fica só nesta aba (sessionStorage) e serve para filtrar demonstrações e montar a
//   mensagem do WhatsApp.
// - Atendimento: o representante pode informar nome/empresa/WhatsApp do cliente. Ficam SÓ nesta aba
//   (sessionStorage), nunca vão para a API, analytics ou URL do site; servem para abrir o WhatsApp do cliente
//   (wa.me) com demonstrações, produtos e um resumo. "Encerrar atendimento" apaga tudo.
import { api, formatBRL, escapeHtml, assetUrl, productUrl, toast } from './lib/api.js?v=fc19d30e4b';
import { TYPES, STYLES } from './sim/registry.js?v=cddd92630b';
import { SEGMENTS, demoTypesFor, thumbUrl, normalizePhone, formatPhone, firstName, greeting, buildSummary } from './lib/presentation-data.js?v=07af080bf4';

const WA = '5521999287921';
const KEY = 'cavax_apresentacao_seg';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const segOf = (k) => SEGMENTS.find((s) => s.key === k) || null;

let current = null;
try {
  current = segOf(sessionStorage.getItem(KEY));
} catch {
  /* sem sessionStorage: começa sem segmento */
}
let catalog = null; // /simulator/catalog → tipo → produto real

const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;

// ---------- Atendimento: cliente desta reunião (só nesta aba) ----------
const CKEY = 'cavax_apresentacao_cliente';
const VKEY = 'cavax_apresentacao_vistos';
const SKIP = 'cavax_apresentacao_pular';
const store = {
  get(k) {
    try {
      return JSON.parse(sessionStorage.getItem(k) || 'null');
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      if (v == null) sessionStorage.removeItem(k);
      else sessionStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* aba sem armazenamento: vale só enquanto a página estiver aberta */
    }
  }
};
let client = (() => {
  const c = store.get(CKEY);
  return c && normalizePhone(c.phone) ? { name: String(c.name || '').slice(0, 60), company: String(c.company || '').slice(0, 80), phone: normalizePhone(c.phone) } : null;
})();
const seen = Object.assign({ demos: [], products: [] }, store.get(VKEY) || {});
const productsBySlug = new Map();

const clientWa = (text) => `https://wa.me/${client.phone}?text=${encodeURIComponent(text)}`;
const absolute = (url) => new URL(url, location.origin).href;

function remember(kind, item, key) {
  const list = seen[kind];
  if (!list.some((x) => x.key === key)) list.push({ ...item, key });
  if (list.length > 8) list.shift();
  store.set(VKEY, seen);
  renderAttend();
}
function rememberProduct(slug) {
  const p = productsBySlug.get(slug);
  if (p) remember('products', { name: p.name, price: formatBRL(p.priceCents), pix: p.pixPriceCents < p.priceCents ? formatBRL(p.pixPriceCents) : '', url: productUrl(p.slug) }, slug);
}

// ---------- WhatsApp ----------
// Sem cliente: botão do topo fala com a CAVAX. Com cliente: abre a conversa com ele.
function waHref(extra = '') {
  const text = `Olá, CAVAX! Conversei com o representante de vocês${current ? ` sobre um projeto para ${current.noun}` : ''}${extra ? ` (${extra})` : ''} e gostaria de um orçamento.`;
  return `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
}
function refreshWa() {
  $$('[data-wa]').forEach((a) => {
    if (client) {
      a.href = clientWa(`${greeting(client)} Foi um prazer conversar${client.company ? ` sobre a ${client.company}` : ''}. Qualquer dúvida, estou à disposição por aqui.`);
      a.setAttribute('aria-label', `Abrir conversa no WhatsApp com ${client.name || formatPhone(client.phone)} (abre em nova aba)`);
      a.classList.add('is-client');
    } else {
      a.href = waHref();
      a.removeAttribute('aria-label');
      a.classList.remove('is-client');
    }
  });
  $$('[data-wa-cavax]').forEach((a) => (a.href = waHref()));
}

// ---------- Enviar ao cliente: WhatsApp dele (se informado); senão compartilhar/copiar ----------
async function share(url, title) {
  const full = absolute(url);
  if (client) {
    window.open(clientWa(`${greeting(client)} Segue ${title}: ${full}`), '_blank', 'noopener');
    return;
  }
  try {
    if (navigator.share) {
      await navigator.share({ title, url: full });
      return;
    }
  } catch (e) {
    if (e?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(full);
    toast('Link copiado. Envie para o cliente.');
  } catch {
    window.prompt('Copie o link:', full);
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-share]');
  if (b) {
    if (b.dataset.kind === 'demo') remember('demos', { title: b.dataset.label, url: b.dataset.share }, b.dataset.share);
    if (b.dataset.kind === 'product') rememberProduct(b.dataset.slug);
    share(b.dataset.share, b.dataset.shareTitle || 'CAVAX');
  }
  const open = e.target.closest('[data-open]');
  if (open) remember('demos', { title: open.dataset.label, url: open.getAttribute('href') }, open.getAttribute('href'));
  const shop = e.target.closest('[data-shop]');
  if (shop) rememberProduct(shop.dataset.shop);
});

// ---------- Painel do atendimento ----------
const dlg = $('#apClient');
const cform = $('[data-client-form]');
function openClient() {
  cform.cName.value = client?.name || '';
  cform.cCompany.value = client?.company || '';
  cform.cPhone.value = client ? formatPhone(client.phone) : '';
  $('#cPhone-error').textContent = '';
  cform.cPhone.removeAttribute('aria-invalid');
  $('[data-client-end]').hidden = !client;
  $('[data-client-skip]').hidden = Boolean(client);
  $('[data-client-save]').textContent = client ? 'Salvar' : 'Iniciar atendimento';
  $('#apClientTitle').textContent = client ? 'Cliente desta reunião' : 'Iniciar atendimento';
  if (typeof dlg.showModal === 'function') dlg.showModal();
  else dlg.setAttribute('open', '');
}
function closeClient() {
  if (dlg.open) dlg.close();
}
function prefillForm() {
  const f = $('#contactForm');
  if (!f || !client) return;
  if (client.name && !f.elements.name.value) f.elements.name.value = client.name;
  if (!f.elements.phone.value) f.elements.phone.value = formatPhone(client.phone);
}
cform.addEventListener('submit', (e) => {
  e.preventDefault();
  const phone = normalizePhone(cform.cPhone.value);
  if (!phone) {
    $('#cPhone-error').textContent = 'Informe um WhatsApp válido com DDD, por exemplo (11) 91234-5678.';
    cform.cPhone.setAttribute('aria-invalid', 'true');
    cform.cPhone.focus();
    return;
  }
  const isNew = !client;
  client = { name: cform.cName.value.replace(/\s+/g, ' ').trim().slice(0, 60), company: cform.cCompany.value.replace(/\s+/g, ' ').trim().slice(0, 80), phone };
  store.set(CKEY, client);
  closeClient();
  refreshClient();
  prefillForm();
  toast(isNew ? `Atendimento iniciado${client.name ? ` com ${firstName(client.name)}` : ''}. Os botões de envio vão para o WhatsApp do cliente.` : 'Dados do cliente atualizados.');
});
cform.cPhone.addEventListener('input', () => {
  cform.cPhone.removeAttribute('aria-invalid');
  $('#cPhone-error').textContent = '';
});
$('[data-client-skip]').addEventListener('click', () => {
  store.set(SKIP, 1);
  closeClient();
});
$('[data-client-close]').addEventListener('click', () => {
  store.set(SKIP, 1);
  closeClient();
});
dlg.addEventListener('cancel', () => store.set(SKIP, 1));
function endClient() {
  const f = $('#contactForm');
  if (f && client) {
    if (f.elements.name.value === client.name) f.elements.name.value = '';
    if (f.elements.phone.value === formatPhone(client.phone)) f.elements.phone.value = '';
  }
  client = null;
  seen.demos = [];
  seen.products = [];
  store.set(CKEY, null);
  store.set(VKEY, null);
  closeClient();
  refreshClient();
  toast('Atendimento encerrado. Os dados do cliente foram apagados deste aparelho.');
}
$('[data-client-end]').addEventListener('click', endClient);
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-client-open]')) openClient();
  if (e.target.closest('[data-client-end-inline]')) endClient();
});

function renderAttend() {
  const box = $('[data-attend]');
  if (!box) return;
  if (!client) {
    box.innerHTML = `<div class="ap-attend-card"><div><p class="ap-attend-title">Atendimento</p><p>Adicione o WhatsApp do cliente para enviar a ele os modelos, os produtos e um resumo desta reunião.</p></div><button type="button" class="btn btn-primary" data-client-open>Adicionar cliente</button></div>`;
    return;
  }
  const who = escapeHtml(client.name || formatPhone(client.phone));
  const summary = buildSummary({ client, segment: current, demos: seen.demos, products: seen.products, origin: location.origin });
  const items = seen.demos.length + seen.products.length;
  box.innerHTML = `<div class="ap-attend-card is-on">
    <div><p class="ap-attend-title">Atendendo ${who}${client.company ? ` · ${escapeHtml(client.company)}` : ''}</p>
    <p>${escapeHtml(formatPhone(client.phone))} · ${items ? `${items} ${items === 1 ? 'item visto' : 'itens vistos'} entra${items === 1 ? '' : 'm'} no resumo` : 'abra demonstrações e produtos para incluí-los no resumo'}.</p></div>
    <div class="ap-attend-actions">
      <a class="btn btn-primary" href="${escapeHtml(clientWa(summary))}" target="_blank" rel="noopener" data-summary>Enviar resumo no WhatsApp<span class="sr-only"> (abre em nova aba)</span></a>
      <button type="button" class="btn btn-outline" data-client-open>Editar</button>
      <button type="button" class="btn btn-outline" data-client-end-inline>Encerrar</button>
    </div></div>`;
}

function labelShares() {
  $$('[data-share]').forEach((b) => {
    b.setAttribute('aria-label', `${client ? 'Enviar no WhatsApp do cliente' : 'Enviar ao cliente'}: ${b.dataset.label || b.dataset.shareTitle}`);
    b.classList.toggle('is-client', Boolean(client));
  });
}

function refreshClient() {
  const label = $('[data-person-label]');
  label.textContent = client ? firstName(client.name) || formatPhone(client.phone) : 'Cliente';
  $('[data-client-open]').classList.toggle('is-on', Boolean(client));
  $('[data-client-open]').setAttribute('aria-label', client ? `Atendimento: ${client.name || formatPhone(client.phone)}. Editar ou encerrar` : 'Iniciar atendimento: informar o WhatsApp do cliente');
  labelShares();
  refreshWa();
  renderAttend();
}

// ---------- Segmento ----------
function setSegment(key, { scroll = false } = {}) {
  current = segOf(key);
  try {
    if (current) sessionStorage.setItem(KEY, current.key);
  } catch {
    /* ignore */
  }
  $$('[data-seg-grid] input').forEach((i) => (i.checked = i.value === current?.key));
  const chip = $('[data-pick-segment]');
  chip.hidden = !current;
  $('[data-client-label]').textContent = current ? current.short : '';
  renderTabs();
  renderDemos();
  labelShares();
  refreshWa();
  renderAttend();
  const msg = $('#message');
  if (msg && current && !msg.value.trim()) msg.placeholder = `Ex.: site para ${current.noun}, o que precisa mostrar, prazo desejado…`;
  if (scroll) $('#demonstracoes').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function renderSegGrid() {
  $('[data-seg-grid]').innerHTML = SEGMENTS.map(
    (s) => `<label class="ap-seg"><input type="radio" name="apSeg" value="${s.key}"${current?.key === s.key ? ' checked' : ''}>${icon(s.icon)}<span>${escapeHtml(s.label)}</span></label>`
  ).join('');
  $('[data-seg-grid]').addEventListener('change', (e) => setSegment(e.target.value, { scroll: true }));
  $('[data-pick-segment]').addEventListener('click', () => {
    $('#inicio').scrollIntoView();
    $('[data-seg-grid] input:checked, [data-seg-grid] input')?.focus();
  });
}

function renderTabs() {
  const box = $('[data-seg-tabs]');
  const sel = (current || SEGMENTS[0]).key;
  box.innerHTML = SEGMENTS.map(
    (s) => `<button type="button" role="tab" id="tab-${s.key}" aria-controls="apDemos" aria-selected="${sel === s.key}" tabindex="${sel === s.key ? 0 : -1}" data-tab="${s.key}">${escapeHtml(s.short)}</button>`
  ).join('');
}
$('[data-seg-tabs]').addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t) setSegment(t.dataset.tab);
});
$('[data-seg-tabs]').addEventListener('keydown', (e) => {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  const i = SEGMENTS.findIndex((s) => s.key === (current || SEGMENTS[0]).key);
  const n = e.key === 'Home' ? 0 : e.key === 'End' ? SEGMENTS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + SEGMENTS.length) % SEGMENTS.length;
  setSegment(SEGMENTS[n].key);
  $(`#tab-${SEGMENTS[n].key}`)?.focus();
});

// ---------- Demonstrações por segmento (só tipos com produto real à venda) ----------
// vitrine=1: marca fictícia por segmento (com logo, parceiros e rodapé completos), sempre identificada como fictícia.
const demoUrl = (type, style, seg) => `/loja/modelos/demo/?tipo=${encodeURIComponent(type)}&estilo=${encodeURIComponent(style)}&seg=${encodeURIComponent(seg)}&vitrine=1`;
const DEFAULT_STYLE = 'hibrido';

function priceLine(p) {
  if (!p) return '';
  return `<p class="ap-demo-price">${p.onSale && p.originalPriceCents > p.priceCents ? `<s>${formatBRL(p.originalPriceCents)}</s> ` : ''}<b>${formatBRL(p.priceCents)}</b>${p.pixPriceCents < p.priceCents ? ` <small>ou ${formatBRL(p.pixPriceCents)} no PIX</small>` : ''}</p>`;
}

function renderDemos() {
  const box = $('[data-demos]');
  box.id = 'apDemos';
  const seg = current || SEGMENTS[0];
  box.setAttribute('aria-labelledby', `tab-${seg.key}`);
  box.setAttribute('role', 'tabpanel');
  const live = catalog ? new Map(catalog.types.map((t) => [t.key, t])) : null;
  const keys = demoTypesFor(seg).filter((k) => !live || live.get(k)?.product);
  if (!keys.length) {
    box.innerHTML = '<p class="ap-note">Nenhum modelo disponível para este segmento agora. Use o simulador completo.</p>';
    return;
  }
  box.innerHTML = keys
    .map((k) => {
      const t = TYPES[k];
      const prod = live?.get(k)?.product || null;
      const thumb = thumbUrl(seg, k, DEFAULT_STYLE);
      const styles = STYLES.map(
        (s, i) => `<label><input type="radio" name="st-${k}" value="${s.key}"${s.key === DEFAULT_STYLE ? ' checked' : ''}><span>${escapeHtml(s.label)}</span></label>`
      ).join('');
      return `<article class="ap-demo" data-type="${k}">
        <div class="ap-demo-media"><img src="${thumb}" alt="" width="480" height="300" loading="lazy" decoding="async"><span class="ap-tag">Demonstrativo</span></div>
        <div class="ap-demo-body">
          <h3>${escapeHtml(t.name)}</h3>
          ${prod?.pages ? `<p>${escapeHtml(prod.pages)}</p>` : ''}
          ${priceLine(prod)}
          <fieldset class="ap-styles"><legend>Estilo</legend>${styles}</fieldset>
          <div class="ap-demo-actions">
            <a class="btn btn-primary" data-open data-label="${escapeHtml(t.name)} (${escapeHtml(STYLES.find((x) => x.key === DEFAULT_STYLE).label)})" href="${demoUrl(k, DEFAULT_STYLE, seg.demo)}" target="_blank" rel="noopener">Abrir demonstração<span class="sr-only"> (abre em nova aba)</span></a>
            ${prod ? `<a class="btn btn-outline" href="${escapeHtml(productUrl(prod.slug))}" target="_blank" rel="noopener">Ver produto<span class="sr-only"> (abre em nova aba)</span></a>` : ''}
            <button type="button" class="ap-icon-btn" data-share="${demoUrl(k, DEFAULT_STYLE, seg.demo)}" data-kind="demo" data-label="${escapeHtml(t.name)} (${escapeHtml(STYLES.find((x) => x.key === DEFAULT_STYLE).label)})" data-share-title="o modelo ${escapeHtml(t.name)} (demonstração com empresa fictícia)" aria-label="Enviar esta demonstração ao cliente">${icon('M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13')}</button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}
$('[data-demos]').addEventListener('change', (e) => {
  const card = e.target.closest('.ap-demo');
  if (!card || e.target.type !== 'radio') return;
  const seg = (current || SEGMENTS[0]).demo;
  const url = demoUrl(card.dataset.type, e.target.value, seg);
  const label = `${TYPES[card.dataset.type].name} (${STYLES.find((x) => x.key === e.target.value).label})`;
  $('[data-open]', card).href = url;
  $('[data-open]', card).dataset.label = label;
  $('[data-share]', card).dataset.label = label;
  $('[data-share]', card).dataset.share = url;
  $('img', card).src = thumbUrl(current || SEGMENTS[0], card.dataset.type, e.target.value);
});

// ---------- Portfólio real (cadastrado no painel) ----------
async function loadPortfolio() {
  const sec = $('[data-portfolio]');
  try {
    const { data } = await api('/portfolio');
    if (!data?.length) throw new Error('vazio');
    $('[data-portfolio-list]').innerHTML = data
      .map((p) => {
        const img = p.imageUrl ? `<img src="${escapeHtml(assetUrl(p.imageUrl))}" alt="" width="640" height="400" loading="lazy" decoding="async">` : `<span class="ap-initial" aria-hidden="true">${escapeHtml((p.client || '?').slice(0, 1))}</span>`;
        const link = /^https:\/\//.test(p.linkUrl || '') ? `<a class="text-link" href="${escapeHtml(p.linkUrl)}" target="_blank" rel="noopener noreferrer">Abrir o site<span class="sr-only"> (abre em nova aba)</span></a>` : '';
        return `<article class="ap-project"><div class="ap-project-media">${img}${p.category ? `<span class="ap-tag">${escapeHtml(p.category)}</span>` : ''}</div>
          <div class="ap-project-body"><p class="ap-client-name">${escapeHtml(p.client)}${p.year ? ` · ${escapeHtml(p.year)}` : ''}</p>${p.title ? `<h3>${escapeHtml(p.title)}</h3>` : ''}${p.description ? `<p>${escapeHtml(p.description)}</p>` : ''}${link}</div></article>`;
      })
      .join('');
    sec.hidden = false;
  } catch {
    sec.hidden = true;
    $$('[data-portfolio-link]').forEach((a) => (a.hidden = true));
  }
}

// ---------- Produtos e parcelas (sempre da loja) ----------
const instCache = new Map();
async function showInstallments(btn) {
  const slug = btn.dataset.inst;
  const out = document.getElementById(btn.getAttribute('aria-controls'));
  const open = btn.getAttribute('aria-expanded') === 'true';
  btn.setAttribute('aria-expanded', String(!open));
  out.hidden = open;
  if (open || out.dataset.loaded) return;
  out.textContent = 'Consultando parcelas…';
  try {
    if (!instCache.has(slug)) instCache.set(slug, api(`/products/${encodeURIComponent(slug)}/installments`).then((r) => r.data));
    const d = await instCache.get(slug);
    if (d.enabled === false || !d.available || !d.options?.length) {
      out.innerHTML = '<p>PIX ou cartão de crédito à vista.</p>';
    } else {
      out.innerHTML = `${d.label ? `<p class="ap-inst-label">${escapeHtml(d.label)}</p>` : ''}<table><caption class="sr-only">Parcelas no cartão</caption><thead><tr><th scope="col">Parcelas</th><th scope="col">Valor</th><th scope="col">Total</th></tr></thead><tbody>${d.options
        .map((o) => `<tr${o.interestFree ? ' class="is-free"' : ''}><td>${o.installments}x</td><td>${formatBRL(o.installmentCents)}${o.interestFree ? ' <small>sem juros</small>' : ''}</td><td>${formatBRL(o.totalCents)}</td></tr>`)
        .join('')}</tbody></table>`;
    }
    out.dataset.loaded = '1';
  } catch {
    instCache.delete(slug);
    out.textContent = 'Não foi possível consultar as parcelas agora. Veja na página do produto.';
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-inst]');
  if (b) {
    showInstallments(b);
    rememberProduct(b.dataset.inst);
  }
});

// Prazo: o texto cadastrado no produto para o simulador (não inventa unidade nem número).
const estimateOf = (slug) => catalog?.types.find((t) => t.product?.slug === slug)?.product.estimate || '';

function productCard(p) {
  const id = `inst-${p.slug}`;
  return `<article class="ap-product">
    ${p.image?.url ? `<img src="${escapeHtml(assetUrl(p.image.url))}" alt="" width="320" height="200" loading="lazy" decoding="async">` : ''}
    <div class="ap-product-body">
      <h3>${escapeHtml(p.name)}</h3>
      ${p.shortDescription ? `<p>${escapeHtml(p.shortDescription)}</p>` : ''}
      <p class="ap-price">${p.onSale && p.originalPriceCents > p.priceCents ? `<s>${formatBRL(p.originalPriceCents)}</s>` : ''}<b>${formatBRL(p.priceCents)}</b></p>
      ${p.pixPriceCents < p.priceCents ? `<p class="ap-pix">${formatBRL(p.pixPriceCents)} no PIX${p.pixDiscountPercent ? ` (${p.pixDiscountPercent}% de desconto)` : ''}</p>` : ''}
      ${estimateOf(p.slug) ? `<p class="ap-meta">Prazo: ${escapeHtml(estimateOf(p.slug))}</p>` : ''}
      <div class="ap-product-actions">
        <button type="button" class="btn btn-outline" data-inst="${escapeHtml(p.slug)}" aria-expanded="false" aria-controls="${id}">Ver parcelas</button>
        <a class="btn btn-primary" href="${escapeHtml(productUrl(p.slug))}" data-shop="${escapeHtml(p.slug)}" target="_blank" rel="noopener">Ver na loja<span class="sr-only"> (abre em nova aba)</span></a>
        <button type="button" class="ap-icon-btn" data-share="${escapeHtml(productUrl(p.slug))}" data-kind="product" data-slug="${escapeHtml(p.slug)}" data-share-title="${escapeHtml(p.name)} — ${formatBRL(p.priceCents)}${p.pixPriceCents < p.priceCents ? ` ou ${formatBRL(p.pixPriceCents)} no PIX` : ''}" aria-label="Enviar ${escapeHtml(p.name)} ao cliente">${icon('M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13')}</button>
      </div>
      <div class="ap-inst" id="${id}" hidden aria-live="polite"></div>
    </div>
  </article>`;
}

function hostingCard(p) {
  const best = (p.annualInstallments || []).filter((o) => o.interestFree).at(-1);
  return `<article class="ap-host${p.highlight ? ' is-highlight' : ''}">
    <h4>${escapeHtml(p.name)}</h4>
    <p class="ap-price"><b>${formatBRL(p.monthlyCents)}</b><small>/mês</small></p>
    <p class="ap-meta">ou ${formatBRL(p.annualCents)}/ano${p.annualSavingsCents ? ` (economize ${formatBRL(p.annualSavingsCents)})` : ''}${best && best.installments > 1 ? ` · anual em até ${best.installments}x sem juros` : ''}</p>
    <ul>${(p.features || []).slice(0, 5).map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
    <a class="text-link" href="/hospedagem/?plano=${encodeURIComponent(p.slug)}" target="_blank" rel="noopener">Detalhes do plano<span class="sr-only"> (abre em nova aba)</span></a>
  </article>`;
}

async function loadPrices() {
  const stamp = $('[data-price-stamp]');
  const [prods, hosting, cat] = await Promise.allSettled([api('/products?perPage=48&sort=destaque'), api('/hosting/plans'), api('/simulator/catalog')]);
  if (cat.status === 'fulfilled') {
    catalog = cat.value.data;
    renderDemos();
    labelShares();
  }
  if (prods.status === 'fulfilled' && prods.value.data?.length) {
    const list = prods.value.data.filter((p) => p.inStock !== false);
    list.forEach((p) => productsBySlug.set(p.slug, p));
    $('[data-products]').innerHTML = list.map(productCard).join('');
    labelShares();
    const t = new Date();
    stamp.innerHTML = `Preços consultados na loja hoje às ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}. <button type="button" class="text-link-inline" data-reload-prices>Atualizar</button>`;
  } else {
    stamp.innerHTML = 'Não foi possível consultar os preços agora. <button type="button" class="text-link-inline" data-reload-prices>Tentar de novo</button>';
    $('[data-products]').innerHTML = '<p><a class="btn btn-outline" href="/loja/" target="_blank" rel="noopener">Abrir a loja</a></p>';
  }
  const plans = hosting.status === 'fulfilled' ? hosting.value.data?.plans || [] : [];
  $('[data-hosting]').innerHTML = plans.length ? plans.map(hostingCard).join('') : '<p class="ap-note"><a class="text-link" href="/hospedagem/" target="_blank" rel="noopener">Ver planos de hospedagem</a></p>';
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-reload-prices]')) return;
  instCache.clear();
  $('[data-price-stamp]').textContent = 'Consultando os preços da loja…';
  loadPrices();
});

// ---------- Barra inferior: destaca a seção visível ----------
function dockSpy() {
  const links = $$('[data-dock]');
  if (!('IntersectionObserver' in window)) return;
  const ids = links.map((a) => a.dataset.dock);
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => (a.dataset.dock === en.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

// ---------- 3D: cena WebGL do topo (motor próprio do simulador) e cartões com profundidade ----------
function mount3d() {
  const box = $('[data-gl]');
  if (!box || !window.CXGL) return;
  const inst = window.CXGL.mount(box, 'crystal', ['#0A0A0A', '#FFFFFF', '#C9A54C']);
  if (inst) box.classList.add('is-gl');
}
const TILT = '.ap-demo, .ap-product, .ap-project, .ap-host, .ap-steps li, .ap-seg';
function tilt() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.(TILT);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${((0.5 - y) * 8).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((x - 0.5) * 10).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest?.(TILT);
    if (el && !el.contains(e.relatedTarget)) {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    }
  });
  document.documentElement.classList.add('ap-can-tilt');
}

// ---------- Início ----------
renderSegGrid();
setSegment(current?.key || null);
refreshClient();
prefillForm();
dockSpy();
loadPortfolio();
loadPrices();
mount3d();
tilt();
// Primeira vez nesta aba: oferece iniciar o atendimento (pode pular).
if (!client && !store.get(SKIP)) openClient();
