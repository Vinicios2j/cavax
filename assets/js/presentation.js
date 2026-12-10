// Central de apresentação comercial (/apresentacao/): ferramenta do representante em reuniões presenciais.
// - Nada é inventado aqui: preços, parcelas, hospedagem e portfólio vêm da API pública da CAVAX no momento da
//   consulta; as demonstrações são os modelos do simulador (empresas fictícias, sempre identificadas).
// - Não envia nada sozinho: o formulário de orçamento é o mesmo da página inicial (tratado em main.js).
// - O segmento escolhido fica só nesta aba (sessionStorage) e serve para filtrar demonstrações e montar a
//   mensagem do WhatsApp. Sem dados pessoais.
import { api, formatBRL, escapeHtml, assetUrl, productUrl, toast } from './lib/api.js?v=fc19d30e4b';
import { TYPES, STYLES } from './sim/registry.js?v=cddd92630b';
import { SEGMENTS, demoTypesFor, thumbUrl } from './lib/presentation-data.js?v=5f1b7f9224';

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

// ---------- WhatsApp: mensagem com o segmento (sem nome, telefone ou dados do cliente) ----------
function waHref(extra = '') {
  const text = `Olá, CAVAX! Conversei com o representante de vocês${current ? ` sobre um projeto para ${current.noun}` : ''}${extra ? ` (${extra})` : ''} e gostaria de um orçamento.`;
  return `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
}
const refreshWa = () => $$('[data-wa]').forEach((a) => (a.href = waHref()));

// ---------- Compartilhar com o cliente (Web Share; senão copia o link) ----------
async function share(url, title) {
  const full = new URL(url, location.origin).href;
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
  if (b) share(b.dataset.share, b.dataset.shareTitle || 'CAVAX');
});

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
  refreshWa();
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
            <a class="btn btn-primary" data-open href="${demoUrl(k, DEFAULT_STYLE, seg.demo)}" target="_blank" rel="noopener">Abrir demonstração<span class="sr-only"> (abre em nova aba)</span></a>
            ${prod ? `<a class="btn btn-outline" href="${escapeHtml(productUrl(prod.slug))}" target="_blank" rel="noopener">Ver produto<span class="sr-only"> (abre em nova aba)</span></a>` : ''}
            <button type="button" class="ap-icon-btn" data-share="${demoUrl(k, DEFAULT_STYLE, seg.demo)}" data-share-title="${escapeHtml(t.name)} — modelo demonstrativo CAVAX" aria-label="Enviar esta demonstração ao cliente">${icon('M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13')}</button>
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
  $('[data-open]', card).href = url;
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
  if (b) showInstallments(b);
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
        <a class="btn btn-primary" href="${escapeHtml(productUrl(p.slug))}" target="_blank" rel="noopener">Ver na loja<span class="sr-only"> (abre em nova aba)</span></a>
        <button type="button" class="ap-icon-btn" data-share="${escapeHtml(productUrl(p.slug))}" data-share-title="${escapeHtml(p.name)} — CAVAX" aria-label="Enviar ${escapeHtml(p.name)} ao cliente">${icon('M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13')}</button>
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
  }
  if (prods.status === 'fulfilled' && prods.value.data?.length) {
    const list = prods.value.data.filter((p) => p.inStock !== false);
    $('[data-products]').innerHTML = list.map(productCard).join('');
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

// ---------- Início ----------
renderSegGrid();
setSegment(current?.key || null);
dockSpy();
loadPortfolio();
loadPrices();
