// Google Tag Manager (contêiner em <meta name="cavax-gtm">) + Modo de Consentimento v2 + eventos do dataLayer.
//
// Ordem (Google: "a ordem do código é vital"):
//   1. dataLayer e gtag() criados e consentimento PADRÃO = negado para tudo — antes de qualquer tag.
//   2. Só depois do "sim" no banner: gtag('consent','update', …) e o carregamento do gtm.js
//      (o mesmo que o snippet oficial faz: <script async src=gtm.js?id=…> + gtag('js', new Date())).
//   3. Recusa ou revogação: consentimento volta a "negado", cookies do Google são apagados e a página recarrega.
// Sem script inline (a CSP bloqueia): tudo roda deste arquivo. Os eventos NÃO levam nome, e-mail, telefone, CPF
// nem dados de cartão.

export const CONSENT_COOKIE = 'cavax_consent';
// 4 = finalidades separadas (medição de audiência × publicidade do Google Ads). Versão anterior pede de novo.
export const CONSENT_VERSION = 4;

const gtmMeta = document.querySelector('meta[name="cavax-gtm"]')?.content || '';
export const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/.test(gtmMeta) ? gtmMeta : '';

window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments); // eslint-disable-line prefer-rest-params
}
window.gtag = window.gtag || gtag;

const DENIED = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' };
if (!window.__cavaxConsentDefault) {
  window.__cavaxConsentDefault = true;
  gtag('consent', 'default', { ...DENIED, functionality_storage: 'granted', security_storage: 'granted', wait_for_update: 500 });
  // Sem consentimento de publicidade, o Google remove os identificadores de anúncio das requisições.
  gtag('set', 'ads_data_redaction', true);
}

export function readConsent() {
  const match = document.cookie.match(/(?:^|;\s*)cavax_consent=([^;]+)/);
  if (!match) return null;
  try {
    const c = JSON.parse(decodeURIComponent(match[1]));
    return c && c.v === CONSENT_VERSION ? { analytics: Boolean(c.analytics), ads: Boolean(c.ads) } : null;
  } catch {
    return null;
  }
}

export function saveConsent({ analytics, ads }) {
  const value = encodeURIComponent(JSON.stringify({ v: CONSENT_VERSION, analytics: Boolean(analytics), ads: Boolean(ads), date: new Date().toISOString().slice(0, 10) }));
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax${secure}`;
}

/** Repassa a escolha do visitante às tags do Google. */
export function updateConsent({ analytics, ads }) {
  const v = (on) => (on ? 'granted' : 'denied');
  gtag('consent', 'update', { analytics_storage: v(analytics), ad_storage: v(ads), ad_user_data: v(ads), ad_personalization: v(ads) });
}

/** Carrega o contêiner uma única vez, e só com alguma finalidade consentida. */
export function loadGtm() {
  const c = readConsent();
  if (!GTM_ID || window.__cavaxGtm || !c || !(c.analytics || c.ads)) return false;
  window.__cavaxGtm = true;
  updateConsent(c);
  gtag('js', new Date());
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  document.head.appendChild(script);
  return true;
}

/** Revogação: consentimento negado e cookies do Google (_ga*, _gcl*, _gid) apagados deste navegador. */
export function revokeGoogle() {
  updateConsent({ analytics: false, ads: false });
  const host = location.hostname;
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-3).join('.')}`, `.${host.split('.').slice(-2).join('.')}`];
  document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^(_ga|_gid|_gcl|_gac)/.test(n)).forEach((name) => {
    domains.forEach((d) => {
      document.cookie = `${name}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ''}`;
    });
  });
}

/** Há alguma finalidade de medição consentida (sem isso nenhum evento entra no dataLayer). */
export function trackingAllowed() {
  const c = readConsent();
  return Boolean(GTM_ID && c && (c.analytics || c.ads));
}

/**
 * Evento para o GTM. ecommerce: limpa o objeto anterior antes (evita misturar itens de eventos diferentes).
 * Retorna false quando não há consentimento (o evento não é registrado).
 */
export function pushEvent(event, params = {}, { ecommerce = false, onProcessed } = {}) {
  if (!trackingAllowed()) return false;
  if (ecommerce) window.dataLayer.push({ ecommerce: null });
  // eventCallback: o próprio GTM chama quando terminou de processar o evento (tags disparadas). Sem eventTimeout de
  // propósito — se o contêiner não carregar (bloqueado, rede), o callback não roda e nada é marcado como enviado.
  window.dataLayer.push({ event, ...params, ...(onProcessed ? { eventCallback: onProcessed } : {}) });
  return true;
}

/** Evento uma vez por chave nesta aba (recarregar a página não repete). */
export function pushOnce(key, event, params, options) {
  const id = `cavax_ev_${key}`;
  try {
    if (sessionStorage.getItem(id)) return false;
  } catch {
    /* sem sessionStorage: segue (o servidor ainda protege a compra) */
  }
  const sent = pushEvent(event, params, options);
  if (sent) {
    try {
      sessionStorage.setItem(id, '1');
    } catch {
      /* ignore */
    }
  }
  return sent;
}

const cents = (v) => Math.round(Number(v) || 0) / 100;
/** Itens no formato do GA4/Google Ads, a partir das linhas do carrinho calculado no servidor (sem dados pessoais). */
export function ecommerceItems(lines = []) {
  return lines.map((l) => ({ item_id: String(l.sku || l.slug || l.productId || ''), item_name: String(l.name || ''), price: cents(l.unitPriceCents), quantity: Number(l.quantity) || 1 }));
}
