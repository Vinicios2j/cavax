// Simulador de sites (/loja/modelos/): escolhe tipo e estilo, personaliza com a marca, recomenda e devolve ao produto.
//
// Regras desta página:
// - Produtos, preços, prazos e recursos vêm SÓ da API (/simulator/catalog, montado a partir dos produtos ativos).
//   Nada comercial é fixado aqui. Se a API falhar, a página explica e oferece tentar de novo.
// - A prévia roda em <iframe sandbox="allow-scripts"> (origem opaca): sem cookies, sem acesso ao site, sem rede.
// - Briefing e logo ficam só na memória do navegador; nada é enviado à CAVAX nem a terceiros.
// - "Escolher este estilo" só volta ao produto: nunca adiciona ao carrinho nem compra sozinho.
// - Eventos de analytics sem dados pessoais (nunca nome, descrição ou logo) e nunca "purchase".
import { api, escapeHtml, productUrl } from './lib/api.js?v=fc19d30e4b';
import { emit } from './lib/track.js?v=0bf4939abb';
import { STYLES, OBJECTIVES, SEGMENTS, TYPES, TYPE_KEYS } from './sim/registry.js?v=6f2a035a16';
import { recommend } from './sim/recommend.js?v=d391d08347';
import { sanitizeProfile, checkLogoBytes, paletteFromPixels, LIMITS, isHex } from './sim/brief.js?v=ca6180b94f';

const root = document.querySelector('[data-sim-root]');
const q = new URLSearchParams(location.search);
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const QA = LOCAL && q.get('qa') === '1'; // QA local: mostra também os tipos futuros (nunca em produção)
const CHOICE_KEY = 'cavax_sim_choice';
const VIEWPORTS = { desktop: { w: 1280, h: 800, label: 'Computador' }, tablet: { w: 768, h: 1024, label: 'Tablet' }, mobile: { w: 390, h: 780, label: 'Celular' } };
const STATE_TEXT = { incluido: 'Incluído', nao_incluido: 'Não incluído', opcional: 'Opcional', nao_aplicavel: 'Não se aplica', consulta: 'Sob consulta' };
const STYLE_LABEL = Object.fromEntries(STYLES.map((s) => [s.key, s.label]));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  catalog: null,
  types: [], // [{key, name, styles, product|null, future}]
  type: null,
  style: 'imersivo',
  viewport: window.innerWidth < 700 ? 'mobile' : 'desktop', // no celular a prévia já abre em tamanho de celular
  origin: null, // tipo do produto de onde o cliente veio (?p=slug)
  brand: null, // { name, segment, description, services, colors, logo: Blob|null }
  profile: null,
  rec: null,
  compare: [],
  frameReady: false,
  demoPage: null,
  demoPages: 0
};

const money = (c) => (Number.isFinite(c) ? (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '');
const entry = (key) => S.types.find((t) => t.key === key) || null;
const thumb = (type, style) => `/assets/images/sim/${type}-${style}.jpg`;

// ------------------------------------------------------------------ carga do catálogo
async function loadCatalog() {
  root.innerHTML = '<h1 class="loading-title">Modelos de site</h1><p class="loading">Carregando modelos disponíveis…</p>';
  try {
    const { data } = await api('/simulator/catalog');
    S.catalog = data;
  } catch (error) {
    root.innerHTML = `<div class="sim-error" role="alert"><h1>Modelos de site</h1><p>Não foi possível carregar os modelos agora. Verifique sua conexão e tente de novo.</p><button class="btn btn-primary" type="button" data-retry>Tentar de novo</button> <a class="btn btn-outline" href="/loja/">Voltar à loja</a></div>`;
    root.querySelector('[data-retry]').addEventListener('click', loadCatalog);
    return;
  }
  const live = (S.catalog.types || []).filter((t) => TYPES[t.key] && t.product);
  S.types = live.map((t) => ({ key: t.key, name: t.product.name, styles: STYLES.map((s) => s.key).filter((k) => (Array.isArray(t.styles) ? t.styles.includes(k) : false)), product: t.product, future: false }));
  if (QA) for (const key of TYPE_KEYS) if (!entry(key)) S.types.push({ key, name: TYPES[key].name, styles: STYLES.map((s) => s.key), product: null, future: TYPES[key].future });
  if (!S.types.length) {
    root.innerHTML = '<div class="sim-error" role="status"><h1>Modelos de site</h1><p>Nenhum modelo está disponível no momento.</p><a class="btn btn-outline" href="/loja/">Ver a loja</a></div>';
    return;
  }
  const slug = (q.get('p') || '').toLowerCase();
  const fromProduct = S.types.find((t) => t.product?.slug === slug);
  S.origin = fromProduct?.key || null;
  const wanted = q.get('tipo');
  S.type = entry(wanted)?.key || S.origin || S.types[0].key;
  const st = q.get('estilo');
  S.style = entry(S.type).styles.includes(st) ? st : entry(S.type).styles[0];
  build();
}

// ------------------------------------------------------------------ estrutura da página
function build() {
  const origin = entry(S.origin);
  root.innerHTML = `
    <nav class="breadcrumbs" aria-label="Trilha"><ol><li><a href="/">Início</a></li><li><a href="/loja/">Loja</a></li>${origin ? `<li><a href="${escapeHtml(productUrl(origin.product.slug))}">${escapeHtml(origin.name)}</a></li>` : ''}<li aria-current="page">Modelos de site</li></ol></nav>
    <header class="sim-head">
      <p class="eyebrow">Simulador de sites</p>
      <h1>Veja como o seu site pode ficar</h1>
      <p class="sim-lead">Navegue por modelos de demonstração em três estilos, aplique a sua marca e receba uma recomendação baseada nos produtos disponíveis. Tudo acontece no seu navegador: nada do que você digitar é enviado.</p>
      ${origin ? `<p class="sim-origin">Você veio de <strong>${escapeHtml(origin.name)}</strong>. <a href="${escapeHtml(productUrl(origin.product.slug))}" data-continue-original>Continuar com o produto original</a></p>` : ''}
    </header>

    <section class="sim-block" aria-labelledby="simTypeT">
      <h2 id="simTypeT" class="sim-h2">1. Tipo de site</h2>
      <div class="sim-types" role="radiogroup" aria-labelledby="simTypeT" data-types></div>
    </section>

    <section class="sim-block" aria-labelledby="simStyleT">
      <h2 id="simStyleT" class="sim-h2">2. Estilo visual</h2>
      <div class="sim-styles" role="radiogroup" aria-labelledby="simStyleT" data-styles></div>
    </section>

    <section class="sim-block sim-preview-block" aria-labelledby="simPrevT">
      <div class="sim-preview-head">
        <h2 id="simPrevT" class="sim-h2">3. Prévia navegável</h2>
        <div class="sim-toolbar" role="toolbar" aria-label="Controles da prévia">
          <div class="sim-seg" role="group" aria-label="Tamanho da tela" data-viewports>
            ${Object.entries(VIEWPORTS).map(([k, v]) => `<button type="button" class="sim-seg-btn" data-vp="${k}" aria-pressed="${k === S.viewport}">${v.label}</button>`).join('')}
          </div>
          <button type="button" class="btn btn-outline btn-small" data-fullscreen>Tela cheia</button>
          <button type="button" class="btn btn-outline btn-small" data-open-brief>Personalizar com a minha marca</button>
          <button type="button" class="btn btn-ghost btn-small" data-reset hidden>Restaurar exemplo</button>
        </div>
      </div>
      <div class="sim-stage" data-stage>
        <p class="sim-flag">Prévia demonstrativa • não é o projeto final</p>
        <div class="sim-frame-box" data-frame-box>
          <iframe class="sim-frame" data-frame title="Prévia demonstrativa do site" src="/loja/modelos/demo/" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="eager"></iframe>
        </div>
        <button type="button" class="btn btn-primary btn-small sim-exit-fs" data-exit-fs hidden>Sair da tela cheia</button>
      </div>
      <p class="sim-status" role="status" aria-live="polite" data-status></p>
      <div class="sim-info" data-info></div>
    </section>

    <section class="sim-block" aria-labelledby="simBriefT" data-brief-block hidden>
      <h2 id="simBriefT" class="sim-h2" tabindex="-1">4. Sua marca e o que o site precisa fazer</h2>
      <form class="sim-brief" data-brief novalidate></form>
    </section>

    <section class="sim-block" aria-labelledby="simRecT" data-rec-block hidden>
      <h2 id="simRecT" class="sim-h2" tabindex="-1">Recomendação</h2>
      <div data-rec aria-live="polite"></div>
      <div data-compare></div>
    </section>

    <aside class="sim-cta" aria-label="Escolha" data-cta></aside>`;

  renderTypes();
  renderStyles();
  renderInfo();
  renderCta();
  bindPreview();
  root.querySelector('[data-open-brief]').addEventListener('click', openBrief);
  root.querySelector('[data-reset]').addEventListener('click', resetBrand);
  root.querySelector('[data-continue-original]')?.addEventListener('click', () => emit('return_to_product', { product: entry(S.origin).product.slug, via: 'original' }));
}

function renderTypes() {
  const box = root.querySelector('[data-types]');
  box.innerHTML = S.types
    .map((t) => `<button type="button" role="radio" class="sim-type" data-type="${escapeHtml(t.key)}" aria-checked="${t.key === S.type}" tabindex="${t.key === S.type ? 0 : -1}">
      <span class="sim-type-name">${escapeHtml(t.name)}</span>
      <span class="sim-type-meta">${t.product ? escapeHtml(t.product.pages || '') : t.future ? 'Tipo futuro · sob consulta (QA)' : 'Sem produto ligado (QA)'}</span>
      ${t.key === S.origin ? '<span class="sim-tag">Seu produto</span>' : ''}</button>`)
    .join('');
  radios(box, '[data-type]', (el) => selectType(el.dataset.type));
}

function renderStyles() {
  const t = entry(S.type);
  const box = root.querySelector('[data-styles]');
  box.innerHTML = STYLES.filter((s) => t.styles.includes(s.key))
    .map((s) => `<button type="button" role="radio" class="sim-style" data-style="${s.key}" aria-checked="${s.key === S.style}" tabindex="${s.key === S.style ? 0 : -1}">
      <img src="${thumb(S.type, s.key)}" alt="" width="480" height="300" loading="lazy" decoding="async">
      <span class="sim-style-name">${escapeHtml(s.label)}</span><span class="sim-style-desc">${escapeHtml(s.short)}</span></button>`)
    .join('');
  box.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));
  radios(box, '[data-style]', (el) => selectStyle(el.dataset.style));
}

/** Grupo de rádio acessível (setas movem a seleção). */
function radios(box, sel, onPick) {
  const items = () => [...box.querySelectorAll(sel)];
  box.addEventListener('click', (e) => {
    const el = e.target.closest(sel);
    if (el) onPick(el);
  });
  box.addEventListener('keydown', (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement);
    if (i < 0) return;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const next = list[(i + d + list.length) % list.length];
    onPick(next);
    box.querySelector(`${sel}[aria-checked="true"]`)?.focus();
  });
}

function selectType(key) {
  if (!entry(key) || key === S.type) return;
  S.type = key;
  if (!entry(key).styles.includes(S.style)) S.style = entry(key).styles[0];
  S.demoPage = null;
  renderTypes();
  renderStyles();
  renderInfo();
  renderCta();
  sendRender();
  root.querySelector(`[data-type="${CSS.escape(key)}"]`)?.focus();
  syncUrl();
}

function selectStyle(key) {
  if (key === S.style) return;
  S.style = key;
  renderStyles();
  renderInfo();
  renderCta();
  sendRender();
  emit('style_selected', { type: S.type, style: S.style });
  syncUrl();
}

function syncUrl() {
  const u = new URL(location.href);
  u.searchParams.set('tipo', S.type);
  u.searchParams.set('estilo', S.style);
  history.replaceState(null, '', u);
}

/** Ficha do tipo: limites e o que o PRODUTO REAL inclui (lido da API). */
function renderInfo() {
  const t = entry(S.type);
  const reg = TYPES[S.type];
  const box = root.querySelector('[data-info]');
  const limit = reg.limits.pages > 1 ? `até ${reg.limits.pages} páginas` : `1 página com até ${reg.limits.sections} seções`;
  if (!t.product) {
    box.innerHTML = `<div class="sim-card"><h3>${escapeHtml(t.name)}</h3><p>Demonstração preparada (${escapeHtml(limit)}). Este tipo ainda não é um produto da loja: não tem preço, prazo ou escopo definidos.</p></div>`;
    return;
  }
  const p = t.product;
  const feats = (p.features || []).filter((f) => STATE_TEXT[f.state]);
  box.innerHTML = `<div class="sim-card">
    <div class="sim-card-head"><h3>${escapeHtml(p.name)}</h3><p class="sim-price">${p.onSale && p.originalPriceCents ? `<s>${money(p.originalPriceCents)}</s> ` : ''}<strong>${money(p.priceCents)}</strong></p></div>
    <p class="sim-meta">${[p.pages, p.estimate ? `Prazo: ${p.estimate}` : '', p.revisions ? `Ajustes: ${p.revisions}` : ''].filter(Boolean).map(escapeHtml).join(' · ')}</p>
    <p class="sim-meta">A demonstração respeita o limite do produto: ${escapeHtml(limit)}.</p>
    ${feats.length ? `<details class="sim-feats"><summary>O que este produto inclui (do cadastro)</summary><ul>${feats.map((f) => `<li class="st-${escapeHtml(f.state)}"><span>${escapeHtml(f.label)}</span><span>${escapeHtml(STATE_TEXT[f.state])}</span></li>`).join('')}</ul><p class="sim-fine">Itens "Opcional" e "Sob consulta" não estão incluídos no preço. A demonstração pode mostrá-los só como exemplo.</p></details>` : ''}
    <p class="sim-fine">Preço e condições confirmados na página do produto e no checkout.</p>
  </div>`;
}

function renderCta() {
  const t = entry(S.type);
  const box = root.querySelector('[data-cta]');
  if (!t.product) {
    box.innerHTML = `<p><strong>${escapeHtml(t.name)}</strong> · ${escapeHtml(STYLE_LABEL[S.style])}</p><p class="sim-fine">Tipo ainda sem produto: fale com a equipe para um orçamento sob consulta.</p><a class="btn btn-outline btn-small" href="/#contato">Falar com a equipe</a>`;
    return;
  }
  box.innerHTML = `<p><strong>${escapeHtml(t.name)}</strong> · ${escapeHtml(STYLE_LABEL[S.style])}</p>
    <div class="sim-cta-actions">
      <a class="btn btn-primary btn-small" href="${escapeHtml(productUrl(t.product.slug))}#contratar" data-choose>Escolher este estilo</a>
      ${S.origin && S.origin !== S.type ? `<a class="btn btn-outline btn-small" href="${escapeHtml(productUrl(entry(S.origin).product.slug))}" data-original>Continuar com o produto original</a>` : ''}
    </div>
    <p class="sim-fine">Você volta à página do produto para revisar e contratar. Nada é adicionado ao carrinho automaticamente.</p>`;
  box.querySelector('[data-choose]').addEventListener('click', () => {
    try {
      sessionStorage.setItem(CHOICE_KEY, JSON.stringify({ slug: t.product.slug, type: S.type, style: S.style, t: Date.now() }));
    } catch {
      /* armazenamento indisponível: segue sem lembrar a escolha */
    }
    emit('return_to_product', { product: t.product.slug, via: 'choose' });
  });
  box.querySelector('[data-original]')?.addEventListener('click', () => emit('return_to_product', { product: entry(S.origin).product.slug, via: 'original' }));
}

// ------------------------------------------------------------------ prévia (iframe isolado)
let frame;
let readyTimer;
/** Se a prévia não responder (ex.: o servidor proíbe o enquadramento), oferece abrir a demonstração numa aba. */
function frameFallback() {
  const stage = root.querySelector('[data-stage]');
  if (S.frameReady || stage.querySelector('[data-frame-fallback]')) return;
  const box = document.createElement('div');
  box.className = 'sim-fallback';
  box.dataset.frameFallback = '';
  box.setAttribute('role', 'status');
  const p = document.createElement('p');
  p.textContent = 'A prévia não pôde ser exibida aqui. Você pode navegar pela demonstração em uma nova aba (com o conteúdo de exemplo).';
  const a = document.createElement('a');
  a.className = 'btn btn-primary btn-small';
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.dataset.fallbackLink = '';
  const upd = () => { a.href = `/loja/modelos/demo/?tipo=${encodeURIComponent(S.type)}&estilo=${encodeURIComponent(S.style)}`; a.textContent = `Abrir a prévia (${STYLE_LABEL[S.style]}) em nova aba`; };
  upd();
  box._upd = upd;
  box.append(p, a);
  stage.appendChild(box);
}

function bindPreview() {
  frame = root.querySelector('[data-frame]');
  const stage = root.querySelector('[data-stage]');
  readyTimer = setTimeout(frameFallback, 6000);
  window.addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow) return; // só a nossa prévia
    const d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.kind === 'ready') {
      S.frameReady = true;
      clearTimeout(readyTimer);
      root.querySelector('[data-frame-fallback]')?.remove();
      sendRender();
      emit('preview_opened', { type: S.type, style: S.style });
    } else if (d.kind === 'nav' && typeof d.page === 'string') {
      S.demoPage = d.page.slice(0, 40);
      S.demoPages = Number(d.pages) || 0;
      const st = root.querySelector('[data-status]');
      st.textContent = `Prévia: ${entry(S.type).name}, estilo ${STYLE_LABEL[S.style]}${S.demoPages > 1 ? ` · ${S.demoPages} páginas para navegar` : ''}.`;
    }
  });
  root.querySelector('[data-viewports]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vp]');
    if (!b) return;
    S.viewport = b.dataset.vp;
    root.querySelectorAll('[data-vp]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    fit();
  });
  const fsBtn = root.querySelector('[data-fullscreen]');
  const exit = root.querySelector('[data-exit-fs]');
  fsBtn.addEventListener('click', async () => {
    if (stage.requestFullscreen) {
      try {
        await stage.requestFullscreen();
        return;
      } catch {
        /* sem suporte: usa o modo CSS */
      }
    }
    stage.classList.add('is-fs');
    exit.hidden = false;
    exit.focus();
    fit();
  });
  const leave = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    stage.classList.remove('is-fs');
    exit.hidden = true;
    fsBtn.focus();
    fit();
  };
  exit.addEventListener('click', leave);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && stage.classList.contains('is-fs') && leave());
  document.addEventListener('fullscreenchange', () => {
    exit.hidden = !document.fullscreenElement;
    fit();
  });
  new ResizeObserver(fit).observe(stage);
  fit();
}

/** Mostra a tela escolhida (ex.: 1280px) dentro da largura disponível, em escala. */
function fit() {
  const box = root.querySelector('[data-frame-box]');
  const stage = root.querySelector('[data-stage]');
  if (!box || !frame) return;
  const vp = VIEWPORTS[S.viewport];
  const full = Boolean(document.fullscreenElement) || stage.classList.contains('is-fs');
  const avail = stage.clientWidth - 2;
  const availH = full ? stage.clientHeight - 56 : vp.h;
  const scale = Math.min(1, avail / vp.w, full ? availH / vp.h : 1);
  frame.style.width = `${vp.w}px`;
  frame.style.height = `${vp.h}px`;
  frame.style.transform = `scale(${scale})`;
  box.style.width = `${Math.round(vp.w * scale)}px`;
  box.style.height = `${Math.round(vp.h * scale)}px`;
  box.dataset.viewport = S.viewport;
}

function sendRender() {
  root.querySelector('[data-frame-fallback]')?._upd?.();
  if (!S.frameReady || !frame?.contentWindow) return;
  const b = S.brand;
  frame.contentWindow.postMessage(
    {
      kind: 'render',
      type: S.type,
      style: S.style,
      page: S.demoPage,
      noGL: q.get('gl') === '0',
      brand: b ? { name: b.name, segment: b.segment, description: b.description, services: b.services, colors: b.colors, logo: b.logo || null } : null
    },
    '*' // a prévia tem origem opaca (sandbox); o conteúdo não tem segredos
  );
}

// ------------------------------------------------------------------ briefing (assistente)
const COND = [
  { key: 'itemsCount', when: ['vender', 'catalogo'], label: 'Quantos produtos ou itens você quer mostrar?', options: [['poucos', 'Poucos (até 20)'], ['medio', 'Alguns (20 a 100)'], ['muitos', 'Muitos (mais de 100)']] },
  { key: 'bookingReal', when: ['agendar'], label: 'O cliente precisa marcar o horário direto no site?', options: [['sim', 'Sim, agenda no site'], ['nao', 'Não, basta pedir por mensagem']] },
  { key: 'filters', when: ['imoveis'], label: 'Precisa de busca com filtros (tipo, bairro, quartos)?', options: [['sim', 'Sim'], ['nao', 'Não, uma lista simples basta']] },
  { key: 'studentArea', when: ['ensinar'], label: 'Os alunos precisam de área com login e aulas?', options: [['sim', 'Sim'], ['nao', 'Não, só divulgar os cursos']] }
];
const ALWAYS = [
  { key: 'pages', label: 'Quantas páginas você imagina?', options: [['1', 'Uma página só'], ['ate4', 'Até 4'], ['ate6', 'Até 6'], ['ate10', 'Até 10'], ['mais', 'Mais de 10']] },
  { key: 'sections', label: 'Em uma página, quantos blocos de conteúdo?', options: [['ate5', 'Até 5'], ['ate10', 'Até 10'], ['mais', 'Mais de 10']], when: (a) => a.pages === '1' },
  { key: 'editContent', label: 'Você quer editar textos e fotos sozinho, por um painel?', options: [['nao', 'Não precisa'], ['sim', 'Sim']] },
  { key: 'login', label: 'Seus clientes precisam fazer login?', options: [['nao', 'Não'], ['sim', 'Sim']] },
  { key: 'whatsapp', label: 'Quer botão de WhatsApp?', options: [['nao', 'Não é essencial'], ['sim', 'Sim']] }
];

function openBrief() {
  const block = root.querySelector('[data-brief-block]');
  if (block.hidden) {
    block.hidden = false;
    renderBrief();
  }
  block.querySelector('h2').focus();
  block.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
}

function fieldError(form, name, msg) {
  const el = form.querySelector(`[data-err="${name}"]`);
  if (el) el.textContent = msg || '';
  const input = form.querySelector(`[name="${name}"]`);
  if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
}

function renderBrief() {
  const form = root.querySelector('[data-brief]');
  const seg = TYPES[S.type] ? SEGMENTS.find((s) => s.key === (S.brand?.segment || 'outro')) : SEGMENTS[0];
  const cols = S.brand?.colors || seg.palette;
  form.innerHTML = `
    <fieldset class="sim-fs"><legend>Sua marca</legend>
      <div class="sim-grid">
        <div class="sim-field"><label for="bName">Nome da empresa ou marca</label><input id="bName" name="brandName" maxlength="${LIMITS.name}" autocomplete="organization"><p class="sim-err" data-err="name"></p></div>
        <div class="sim-field"><label for="bSeg">Segmento</label><select id="bSeg" name="segment">${SEGMENTS.map((s) => `<option value="${s.key}"${s.key === seg.key ? ' selected' : ''}>${escapeHtml(s.label)}</option>`).join('')}</select></div>
        <div class="sim-field wide"><label for="bDesc">Descrição curta <span class="sim-fine">(até ${LIMITS.description} caracteres)</span></label><textarea id="bDesc" name="description" rows="3" maxlength="${LIMITS.description}"></textarea></div>
        <div class="sim-field wide"><label for="bServ">Serviços ou produtos principais <span class="sim-fine">(um por linha, até ${LIMITS.services})</span></label><textarea id="bServ" name="services" rows="3" maxlength="400"></textarea></div>
        <div class="sim-field"><label for="bLogo">Logo <span class="sim-fine">(PNG, JPEG ou WebP, até 5 MB; opcional)</span></label><input id="bLogo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" class="sim-file"><p class="sim-err" data-err="logo" aria-live="polite"></p><p class="sim-fine">O logo é lido só no seu navegador e não é enviado.</p></div>
        <fieldset class="sim-field sim-colors"><legend>Cores <span class="sim-fine">(até 3)</span></legend>
          ${['Base escura', 'Fundo claro', 'Destaque'].map((l, i) => `<label class="sim-color"><input type="color" name="c${i}" value="${escapeHtml(cols[i])}"><span>${l}</span></label>`).join('')}
          <button type="button" class="btn btn-ghost btn-small" data-logo-colors hidden>Usar cores do logo</button>
        </fieldset>
      </div>
    </fieldset>
    <fieldset class="sim-fs"><legend>O que o site precisa fazer <span class="sim-fine">(escolha até 5)</span></legend>
      <div class="sim-checks">${OBJECTIVES.map((o) => `<label class="sim-check"><input type="checkbox" name="obj" value="${o.key}"><span>${escapeHtml(o.label)}</span></label>`).join('')}</div>
      <p class="sim-err" data-err="obj" aria-live="polite"></p>
      <div class="sim-field" data-primary-wrap hidden><label for="bPrimary">Objetivo principal</label><select id="bPrimary" name="primary"></select></div>
    </fieldset>
    <fieldset class="sim-fs"><legend>Detalhes</legend><div class="sim-grid" data-questions></div></fieldset>
    <div class="sim-actions">
      <button class="btn btn-primary" type="submit">Aplicar na prévia e recomendar</button>
      <button class="btn btn-outline" type="button" data-apply-only>Só aplicar a marca na prévia</button>
    </div>
    <p class="sim-fine">Nada é enviado: a recomendação é calculada no seu navegador com os produtos disponíveis na loja.</p>`;

  if (S.profile) {
    form.elements.brandName.value = S.profile.name;
    form.elements.description.value = S.profile.description;
    form.elements.services.value = S.profile.services.join('\n');
    form.querySelectorAll('[name="obj"]').forEach((c) => (c.checked = S.profile.objectives.includes(c.value)));
  }
  const questions = () => {
    const box = form.querySelector('[data-questions]');
    const objs = [...form.querySelectorAll('[name="obj"]:checked')].map((c) => c.value);
    const prev = Object.fromEntries([...box.querySelectorAll('select')].map((s) => [s.name, s.value]));
    const saved = { ...(S.profile?.answers || {}), ...prev };
    const list = [...COND.filter((c) => c.when.some((w) => objs.includes(w))), ...ALWAYS];
    const answers = { ...saved };
    box.innerHTML = list
      .filter((c) => typeof c.when !== 'function' || c.when(answers))
      .map((c) => `<div class="sim-field"><label for="q-${c.key}">${escapeHtml(c.label)}</label><select id="q-${c.key}" name="${c.key}"><option value="">Não sei / tanto faz</option>${c.options.map(([v, l]) => `<option value="${v}"${saved[c.key] === v ? ' selected' : ''}>${escapeHtml(l)}</option>`).join('')}</select></div>`)
      .join('');
    // Objetivo principal: só quando houver mais de um.
    const wrap = form.querySelector('[data-primary-wrap]');
    const sel = form.elements.primary;
    const cur = sel.value || S.profile?.primary;
    wrap.hidden = objs.length < 2;
    sel.innerHTML = objs.map((o) => `<option value="${o}"${o === cur ? ' selected' : ''}>${escapeHtml(OBJECTIVES.find((x) => x.key === o).label)}</option>`).join('');
  };
  questions();
  form.addEventListener('change', (e) => {
    if (e.target.name === 'obj') {
      const n = form.querySelectorAll('[name="obj"]:checked').length;
      if (n > 5) {
        e.target.checked = false;
        fieldError(form, 'obj', 'Escolha até 5 objetivos.');
      } else fieldError(form, 'obj', '');
      questions();
    }
    if (e.target.name === 'pages') questions();
    if (e.target.name === 'segment' && !S.brand?.customColors) {
      const pal = SEGMENTS.find((s) => s.key === e.target.value).palette;
      pal.forEach((c, i) => (form.elements[`c${i}`].value = c));
    }
    if (/^c[012]$/.test(e.target.name) && S.brand) S.brand.customColors = true;
  });
  form.elements.logo.addEventListener('change', () => readLogo(form));
  form.querySelector('[data-logo-colors]').addEventListener('click', () => {
    if (!S.logoPalette) return;
    S.logoPalette.forEach((c, i) => (form.elements[`c${i}`].value = c));
  });
  form.querySelector('[data-apply-only]').addEventListener('click', () => submit(form, false));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submit(form, true);
  });
}

let logoBlob = null;
async function readLogo(form) {
  const file = form.elements.logo.files[0];
  logoBlob = null;
  S.logoPalette = null;
  form.querySelector('[data-logo-colors]').hidden = true;
  fieldError(form, 'logo', '');
  if (!file) return;
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const check = checkLogoBytes(head, file.size);
  if (!check.ok) {
    form.elements.logo.value = '';
    fieldError(form, 'logo', check.error);
    return;
  }
  try {
    // Decodifica e redesenha num canvas: o que vai para a prévia é um PNG novo (sem metadados ou conteúdo oculto).
    const bmp = await createImageBitmap(new Blob([file], { type: check.type }));
    if (bmp.width > LIMITS.logoPx || bmp.height > LIMITS.logoPx) throw new Error(`O logo pode ter até ${LIMITS.logoPx} px de lado.`);
    const scale = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    const ctx = c.getContext('2d');
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    S.logoPalette = paletteFromPixels(px, SEGMENTS.find((s) => s.key === form.elements.segment.value).palette);
    logoBlob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Não foi possível ler o logo.'))), 'image/png'));
    form.querySelector('[data-logo-colors]').hidden = false;
  } catch (err) {
    form.elements.logo.value = '';
    fieldError(form, 'logo', err.message && err.message.startsWith('O logo') ? err.message : 'Não foi possível ler este arquivo de imagem.');
  }
}

function submit(form, withRec) {
  const objs = [...form.querySelectorAll('[name="obj"]:checked')].map((c) => c.value);
  const answers = Object.fromEntries([...form.querySelectorAll('[data-questions] select')].filter((s) => s.value).map((s) => [s.name, s.value]));
  const raw = {
    name: form.elements.brandName.value,
    segment: form.elements.segment.value,
    description: form.elements.description.value,
    services: form.elements.services.value,
    objectives: objs,
    primary: form.elements.primary.value,
    answers,
    colors: [form.elements.c0.value, form.elements.c1.value, form.elements.c2.value].filter(isHex)
  };
  const profile = sanitizeProfile(raw);
  if (raw.name.trim() && !profile.name) fieldError(form, 'brandName', 'Use letras e números no nome.');
  else fieldError(form, 'brandName', '');
  if (withRec && !profile.objectives.length) {
    fieldError(form, 'obj', 'Escolha pelo menos um objetivo para recebermos uma recomendação.');
    form.querySelector('[name="obj"]').focus();
    return;
  }
  S.profile = profile;
  S.brand = { name: profile.name, segment: profile.segment, description: profile.description, services: profile.services, colors: profile.colors, logo: logoBlob, customColors: S.brand?.customColors };
  root.querySelector('[data-reset]').hidden = false;
  sendRender();
  if (withRec) showRecommendation();
  else root.querySelector('[data-stage]').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
}

function resetBrand() {
  S.brand = null;
  S.profile = null;
  logoBlob = null;
  S.rec = null;
  S.compare = [];
  root.querySelector('[data-reset]').hidden = true;
  const rb = root.querySelector('[data-rec-block]');
  rb.hidden = true;
  const bb = root.querySelector('[data-brief-block]');
  if (!bb.hidden) renderBrief();
  sendRender();
  root.querySelector('[data-status]').textContent = 'Prévia restaurada com o exemplo.';
}

// ------------------------------------------------------------------ recomendação e comparação
function showRecommendation() {
  S.rec = recommend(S.profile, S.catalog, S.origin);
  S.compare = [];
  const block = root.querySelector('[data-rec-block]');
  block.hidden = false;
  const r = S.rec;
  const box = root.querySelector('[data-rec]');
  const card = (c) => `<article class="sim-rec ${c.fit === 'recomendado' ? 'is-top' : ''}">
      <p class="sim-rec-fit">${c.fit === 'recomendado' ? 'Recomendado' : c.fit === 'alternativa' ? 'Alternativa' : 'Atende com itens a confirmar'}</p>
      <h3>${escapeHtml(c.name)}</h3>
      <p class="sim-price"><strong>${escapeHtml(c.price || '')}</strong></p>
      <ul class="sim-why">${c.reasons.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
      ${c.confirm.length ? `<div class="sim-confirm"><p>Depende de confirmação:</p><ul>${c.confirm.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul></div>` : ''}
      ${c.budget ? `<p class="sim-fine">${escapeHtml(c.budget)}</p>` : ''}
      <div class="sim-rec-act">
        <button type="button" class="btn btn-outline btn-small" data-see="${escapeHtml(c.key)}">Ver modelo</button>
        <a class="btn btn-ghost btn-small" href="${escapeHtml(productUrl(c.slug))}">Página do produto</a>
        ${c.key !== S.origin ? `<label class="sim-check small"><input type="checkbox" data-cmp="${escapeHtml(c.key)}"><span>Comparar</span></label>` : ''}
      </div>
    </article>`;
  const current = r.current && S.origin
    ? `<div class="sim-current ${r.current.meets ? 'ok' : 'gap'}"><h3>O produto de onde você veio: ${escapeHtml(r.current.name)}</h3>${r.current.meets ? '<p>Atende ao que você descreveu.</p>' : `<p>Pontos que este produto não cobre ou que dependem de confirmação:</p><ul>${r.current.gaps.map((g) => `<li>${escapeHtml(g.label)} — ${escapeHtml(g.state)}</li>`).join('')}</ul>`}<a class="btn btn-outline btn-small" href="${escapeHtml(productUrl(entry(S.origin).product.slug))}" data-original-rec>Continuar com o produto original</a></div>`
    : '';
  box.innerHTML = `
    ${r.message ? `<p class="sim-msg" role="note">${escapeHtml(r.message)}</p>` : ''}
    ${current}
    ${r.ranking.length || r.alternatives.length ? `<div class="sim-recs">${[...r.ranking, ...r.alternatives].map(card).join('')}</div>` : ''}
    ${r.status === 'needs-input' ? '<p>Marque ao menos um objetivo.</p>' : ''}
    ${r.status === 'no-match' && !r.alternatives.length ? '<a class="btn btn-primary" href="/#contato">Falar com a equipe</a>' : ''}
    <p class="sim-fine">Como recomendamos: regras fixas e explicáveis sobre os objetivos e respostas acima, usando só produtos ativos da loja. Itens opcionais, sob consulta ou com informação conflitante no cadastro nunca contam como incluídos. Não usamos inteligência artificial nem enviamos suas respostas.</p>`;
  box.querySelectorAll('[data-see]').forEach((b) => b.addEventListener('click', () => {
    selectType(b.dataset.see);
    root.querySelector('[data-stage]').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  }));
  box.querySelectorAll('[data-cmp]').forEach((c) => c.addEventListener('change', () => {
    const k = c.dataset.cmp;
    if (c.checked) {
      if (S.compare.length >= 2) {
        c.checked = false;
        root.querySelector('[data-status]').textContent = 'Compare até 2 alternativas por vez.';
        return;
      }
      S.compare.push(k);
    } else S.compare = S.compare.filter((x) => x !== k);
    renderCompare();
  }));
  box.querySelector('[data-original-rec]')?.addEventListener('click', () => emit('return_to_product', { product: entry(S.origin).product.slug, via: 'original' }));
  renderCompare();
  emit('recommendation_shown', { status: r.status, count: r.ranking.length + r.alternatives.length });
  block.querySelector('h2').focus();
  block.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
}

function renderCompare() {
  const box = root.querySelector('[data-compare]');
  const keys = [...(S.origin ? [S.origin] : []), ...S.compare].filter((k, i, a) => a.indexOf(k) === i && entry(k)?.product);
  if (keys.length < 2) {
    box.innerHTML = S.compare.length ? '<p class="sim-fine">Escolha mais uma opção para comparar.</p>' : '';
    return;
  }
  const prods = keys.map((k) => entry(k).product);
  const labels = [];
  prods.forEach((p) => (p.features || []).forEach((f) => !labels.some((l) => l[0] === f.key) && STATE_TEXT[f.state] && labels.push([f.key, f.label])));
  const st = (p, key) => STATE_TEXT[(p.features || []).find((f) => f.key === key)?.state] || '—';
  box.innerHTML = `<div class="sim-table-wrap" tabindex="0" role="region" aria-label="Comparação de produtos"><table class="sim-table">
    <caption>Comparação (dados do cadastro de cada produto)</caption>
    <thead><tr><th scope="col">Item</th>${prods.map((p, i) => `<th scope="col">${escapeHtml(p.name)}${keys[i] === S.origin ? ' <span class="sim-tag">Seu produto</span>' : ''}</th>`).join('')}</tr></thead>
    <tbody>
      <tr><th scope="row">Preço</th>${prods.map((p) => `<td>${money(p.priceCents)}</td>`).join('')}</tr>
      <tr><th scope="row">Estrutura</th>${prods.map((p) => `<td>${escapeHtml(p.pages || '—')}</td>`).join('')}</tr>
      <tr><th scope="row">Prazo</th>${prods.map((p) => `<td>${escapeHtml(p.estimate || '—')}</td>`).join('')}</tr>
      <tr><th scope="row">Ajustes</th>${prods.map((p) => `<td>${escapeHtml(p.revisions || '—')}</td>`).join('')}</tr>
      ${labels.map(([k, l]) => `<tr><th scope="row">${escapeHtml(l)}</th>${prods.map((p) => `<td>${escapeHtml(st(p, k))}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
    <div class="sim-cmp-act">${keys.map((k) => `<a class="btn btn-outline btn-small" href="${escapeHtml(productUrl(entry(k).product.slug))}">${k === S.origin ? 'Continuar com o produto original' : `Ir para ${escapeHtml(entry(k).name)}`}</a>`).join('')}</div>`;
}

loadCatalog();
