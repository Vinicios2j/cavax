import { api, setCsrf, showFieldErrors, setStatus, toast } from './lib/api.js?v=fc19d30e4b';
import { cart, updateBadge, enableServerSync } from './lib/cart.js?v=1dbfc91275';
import { GTM_ID, readConsent, saveConsent, loadGtm, revokeGoogle, pushEvent } from './lib/gtm.js?v=1a79a04cbb';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Navegação ----------

// ------------------------------------------------------------------ tema de Natal
// Liga sozinho de 1º de dezembro a 6 de janeiro (Dia de Reis) e desliga depois — sem precisar de deploy.
// Só decoração: nada é gravado, nenhuma requisição externa; a neve respeita "reduzir movimento".
const isNatal = (d = new Date()) => (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 6);
if (isNatal()) {
  document.documentElement.classList.add('is-natal');
  const hero = document.querySelector('.page-home .hero');
  const heroCopy = hero?.querySelector('.hero-copy');
  if (heroCopy && !heroCopy.querySelector('.natal-badge')) {
    const badge = document.createElement('a');
    badge.className = 'natal-badge';
    badge.href = '/loja/';
    badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/></svg>';
    badge.append('Especial de Natal ');
    const more = document.createElement('span');
    more.textContent = '· ver soluções na loja';
    badge.append(more);
    heroCopy.prepend(badge);
  }
  if (hero && !reduceMotion && !hero.querySelector('.natal-snow')) {
    const snow = document.createElement('div');
    snow.className = 'natal-snow';
    snow.setAttribute('aria-hidden', 'true');
    const flakes = window.innerWidth < 760 ? 18 : 34;
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < flakes; i += 1) {
      const f = document.createElement('i');
      f.style.setProperty('--x', `${rnd(0, 100).toFixed(2)}%`);
      f.style.setProperty('--s', `${rnd(2, 5).toFixed(1)}px`);
      f.style.setProperty('--o', rnd(0.25, 0.7).toFixed(2));
      f.style.setProperty('--d', `${rnd(9, 18).toFixed(1)}s`);
      f.style.setProperty('--delay', `-${rnd(0, 18).toFixed(1)}s`);
      f.style.setProperty('--drift', `${rnd(-40, 40).toFixed(0)}px`);
      snow.append(f);
    }
    hero.prepend(snow);
  }
  const lojaTitle = document.getElementById('lojaTitle');
  if (lojaTitle && !lojaTitle.previousElementSibling?.classList.contains('natal-eyebrow')) {
    const eyebrow = document.createElement('p');
    eyebrow.className = 'natal-eyebrow';
    eyebrow.append(document.createElement('i'), 'Especial de Natal');
    lojaTitle.before(eyebrow);
  }
}

const nav = document.getElementById('nav');
const toggle = document.getElementById('menuToggle');
const links = document.getElementById('navLinks');

const onScroll = () => nav?.classList.toggle('scrolled', window.scrollY > 20);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

function setMenu(open) {
  links?.classList.toggle('open', open);
  toggle?.setAttribute('aria-expanded', String(open));
  toggle?.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}
toggle?.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && links?.classList.contains('open')) {
    setMenu(false);
    toggle?.focus();
  }
});

// ---------- Animações (revelação, cena 3D do hero, tilt, diagramas): ver lib/motion.js ----------
import './lib/motion.js?v=fda37c7976';
import { captureCreatorRef } from './lib/creator-ref.js?v=6a9ca332b1';

// ---------- Vídeo do VATEC OS: toca (sem som) quando a seção está visível ----------
const productVideo = document.getElementById('cavaxProductVideo');
if (productVideo) {
  productVideo.volume = 0.1;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            productVideo.play().catch(() => {});
          } else {
            productVideo.pause();
          }
        });
      },
      { threshold: [0, 0.6, 1] }
    );
    videoObserver.observe(productVideo);
  }
}

// ---------- Vídeo de apresentação do YouTube: carrega o player só ao clicar ----------
document.querySelectorAll('[data-youtube-id]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const id = btn.dataset.youtubeId;
    if (!/^[\w-]{11}$/.test(id)) return;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    iframe.title = 'Vídeo de apresentação da CAVAX';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    btn.replaceWith(iframe);
  })
);

// ---------- Carrinho: contador e botões "Adicionar" ----------
updateBadge();

// Conta no cabeçalho: mostra o nome de quem está logado (a sessão fica salva por cookie HttpOnly).
export function setAccountHeader(customer) {
  const link = document.querySelector('[data-account-link]');
  if (!link) return;
  const label = link.querySelector('[data-account-label]');
  if (customer) {
    const first = String(customer.name || '').trim().split(/\s+/)[0] || 'Minha conta';
    label.textContent = first;
    link.title = `Minha conta (${customer.email})`;
    link.setAttribute('aria-label', `Minha conta — ${first}`);
    link.classList.add('is-logged');
  } else {
    label.textContent = 'Entrar';
    link.title = 'Entrar ou criar conta';
    link.setAttribute('aria-label', 'Entrar ou criar conta');
    link.classList.remove('is-logged');
  }
}
window.addEventListener('cavax:account', (e) => setAccountHeader(e.detail));
if (document.querySelector('[data-account-link]')) {
  api('/customers/me')
    .then(({ data }) => {
      setAccountHeader(data.customer);
      if (!data.customer || !data.csrfToken) return;
      // Cliente logado: guarda o carrinho na conta (operacional; o lembrete por e-mail depende do aceite de novidades).
      setCsrf(data.csrfToken);
      const save = (items) => api('/customers/me/cart', { method: 'PUT', body: { items } }).catch(() => {});
      enableServerSync(save);
      if (cart.items().length) save(cart.items());
    })
    .catch(() => {});
}
document.addEventListener('cart:change', updateBadge);
window.addEventListener('storage', updateBadge);
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add-to-cart]');
  if (!button) return;
  const id = Number(button.dataset.addToCart);
  if (!Number.isInteger(id)) return;
  cart.add(id, 1);
  toast(`"${button.dataset.name}" foi adicionado ao carrinho.`, { href: '/loja/carrinho/', label: 'Ver carrinho' });
});

// ---------- Formulário de contato (registrado na API) ----------
const form = document.getElementById('contactForm');
if (form) {
  // Vindo de uma página de serviço (/?servico=...#contato): já deixa o serviço selecionado.
  // Só aceita um valor que exista exatamente na lista de opções do formulário.
  const preset = new URLSearchParams(location.search).get('servico');
  if (preset && form.service) {
    const option = Array.from(form.service.options).find((o) => !o.disabled && o.value === preset);
    if (option) form.service.value = option.value;
  }
  // Links da própria página (data-servico) também deixam o serviço escolhido antes de rolar até o formulário.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-servico]');
    if (!link || !form.service) return;
    const option = Array.from(form.service.options).find((o) => !o.disabled && o.value === link.dataset.servico);
    if (option) form.service.value = option.value;
  });
  let channel = 'site';
  form.querySelectorAll('[data-channel]').forEach((btn) => btn.addEventListener('click', () => {
    channel = btn.dataset.channel;
  }));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const payload = {
      name: data.name?.trim(),
      email: data.email?.trim(),
      phone: data.phone?.trim() || null,
      service: data.service || '',
      message: data.message?.trim() || null,
      privacyConsent: form.privacyConsent.checked,
      website: data.website || ''
    };
    const buttons = form.querySelectorAll('button[type="submit"]');
    buttons.forEach((b) => {
      b.disabled = true;
    });
    // Abre a janela já no clique (evita bloqueio de pop-up) e só preenche depois do envio.
    const whatsappNumber = form.dataset.whatsapp;
    const popup = channel === 'whatsapp' && whatsappNumber ? window.open('', '_blank') : null;
    setStatus(form, 'Enviando…');
    try {
      await api('/contact', { method: 'POST', body: payload });
      // Conversão "lead": só depois que a API registrou o pedido de orçamento. Sem nome, e-mail, telefone ou mensagem.
      pushEvent('generate_lead', { lead_source: 'formulario_orcamento', lead_channel: channel === 'whatsapp' ? 'whatsapp' : 'site', lead_service: payload.service || 'nao_informado' });
      showFieldErrors(form, []);
      setStatus(form, 'Mensagem enviada! Nossa equipe retornará assim que possível.', 'success');
      if (popup) {
        // Sem nome, e-mail ou mensagem na URL: os dados já chegaram ao painel pelo formulário.
        const label = form.querySelector(`select[name="service"] option[value="${CSS.escape(payload.service || '')}"]`)?.textContent?.trim();
        const text = `Olá, CAVAX! Acabei de enviar o formulário do site${label ? ` sobre: ${label}` : ''}. Podemos conversar?`;
        popup.opener = null;
        popup.location.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
      }
      form.reset();
    } catch (error) {
      popup?.close();
      if (!showFieldErrors(form, error.details)) setStatus(form, error.message, 'error');
      else setStatus(form, 'Revise os campos destacados.', 'error');
    } finally {
      buttons.forEach((b) => {
        b.disabled = false;
      });
      channel = 'site';
    }
  });
}

// ---------- Consentimento de cookies (LGPD) ----------
// Duas finalidades separadas: essenciais (sempre ativos: sessão, carrinho, CSRF) e medição de audiência
// (opcional: analytics first-party da CAVAX e a tag do Google Ads/Analytics). Nada opcional roda antes do "sim".
// Consentimento, GTM e Modo de Consentimento ficam em lib/gtm.js (o padrão "negado" já foi definido no import).
let firstParty = { enabled: false, heatmap: true };

function pageContext() {
  const product = document.querySelector('[data-product-slug]')?.dataset.productSlug;
  return product && /^[a-z0-9-]{1,90}$/.test(product) ? { product } : {};
}

async function loadAnalytics({ flush = false } = {}) {
  loadGtm();
  if (!firstParty.enabled || !readConsent()?.analytics) return;
  const tracker = await import('./lib/analytics.js?v=765bc33c37');
  // flush: eventos desta página antes do carregamento só valem se o consentimento já existia.
  tracker.start({ heatmap: firstParty.heatmap, page: pageContext(), flush });
  window.__cavaxAnalyticsStarted = true;
  document.dispatchEvent(new CustomEvent('analytics:ready', { detail: tracker }));
}

async function revokeAnalytics() {
  try {
    const tracker = await import('./lib/analytics.js?v=765bc33c37');
    tracker.revoke();
  } catch {
    /* ignore */
  }
}

const banner = document.getElementById('cookieBanner');
function openBanner(customize = false) {
  if (!banner) return;
  const consent = readConsent();
  banner.hidden = false;
  const options = banner.querySelector('#cookieOptions');
  options.hidden = !customize;
  options.analytics.checked = Boolean(consent?.analytics);
  if (options.ads) options.ads.checked = Boolean(consent?.ads);
  banner.querySelector('[data-cookie-action="save"]').hidden = !customize;
  banner.querySelector('[data-cookie-action="customize"]').hidden = customize;
  // Aberto sozinho (1ª visita) não rouba o foco: o primeiro Tab continua no "Pular para o conteúdo".
  if (customize) banner.querySelector('button')?.focus();
}
function closeBanner() {
  if (banner) banner.hidden = true;
}

banner?.addEventListener('click', (event) => {
  const action = event.target.closest('[data-cookie-action]')?.dataset.cookieAction;
  if (!action) return;
  if (action === 'customize') return openBanner(true);
  const before = readConsent();
  const opts = banner.querySelector('#cookieOptions');
  const pick = (name) => (action === 'accept' ? true : action === 'reject' ? false : Boolean(opts[name]?.checked));
  const choice = { analytics: pick('analytics'), ads: pick('ads') };
  saveConsent(choice);
  closeBanner();
  // Recusa ou revogação de algo que estava ativo: consentimento negado no Google, cookies apagados e recarrega.
  const revokedAnalytics = !choice.analytics && (before?.analytics || window.__cavaxAnalyticsStarted);
  const revokedGoogle = window.__cavaxGtm && (!choice.analytics || !choice.ads);
  if (!choice.analytics) revokeAnalytics();
  if (!choice.ads || !choice.analytics) revokeGoogle();
  if (revokedAnalytics || revokedGoogle) {
    setTimeout(() => location.reload(), 300);
    return;
  }
  if (choice.analytics || choice.ads) loadAnalytics();
});
document.querySelectorAll('[data-cookie-preferences]').forEach((btn) => btn.addEventListener('click', () => openBanner(true)));

loadGtm(); // só carrega se já houver consentimento salvo
// O banner só aparece quando existe medição opcional configurada (Google Analytics ou o analytics da CAVAX).
api('/site/settings')
  .then(({ data }) => {
    firstParty = { enabled: Boolean(data.analytics?.enabled), heatmap: data.analytics?.heatmap !== false };
  })
  .catch(() => {})
  .finally(() => {
    const c = readConsent();
    if (c?.analytics || c?.ads) loadAnalytics({ flush: true });
    else if (!c && (GTM_ID || firstParty.enabled)) openBanner(false);
  });

// ---------- Vídeo "clique para carregar" ----------
// Nada é baixado do YouTube (nem o IP do visitante é enviado ao Google) até a pessoa clicar em assistir.
document.querySelectorAll('[data-video-embed]').forEach((box) => {
  const button = box.querySelector('button');
  if (!button) return;
  button.addEventListener('click', () => {
    const id = box.dataset.videoEmbed;
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
    iframe.title = box.dataset.videoTitle || 'Vídeo';
    iframe.width = '1920';
    iframe.height = '1080';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    box.replaceChildren(iframe);
  });
});

// Link de criador de conteúdo (?ref=CODIGO): guarda o código para o checkout e conta o clique.
captureCreatorRef();

// ---------- Clique no WhatsApp (dataLayer "whatsapp_click") ----------
// Conta o clique efetivo em links do WhatsApp (não é venda nem lead). Sem número de telefone nem texto da mensagem.
let lastWhatsapp = 0;
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link) return;
  let host = '';
  try {
    host = new URL(link.href, location.href).hostname;
  } catch {
    return;
  }
  if (!/^(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)$/.test(host)) return;
  if (Date.now() - lastWhatsapp < 1500) return; // duplo clique não conta duas vezes
  const where = link.classList.contains('wa-float') ? 'botao_flutuante' : link.closest('header') ? 'cabecalho' : link.closest('footer') ? 'rodape' : link.closest('section[id]')?.id || 'pagina';
  if (pushEvent('whatsapp_click', { link_location: where, page_path: location.pathname })) lastWhatsapp = Date.now();
}, { capture: true });
