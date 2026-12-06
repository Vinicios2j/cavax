// Programa de criadores: guarda o código do link (?ref=CODIGO) para preencher o checkout e conta o clique.
// Fica só neste navegador (localStorage "cavax_ref", 30 dias). O servidor soma 1 no contador do dia do
// criador e não guarda nada sobre quem clicou.
import { api } from './api.js?v=fc19d30e4b';

const KEY = 'cavax_ref';
const CLICKED = 'cavax_ref_click';
const DAYS = 30;
const VALID = /^[A-Z0-9-]{3,20}$/;

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* modo privado: segue sem guardar */
  }
}

/** Código guardado (ou null se não houver ou tiver passado de 30 dias). */
export function storedCreatorCode() {
  const ref = read(KEY);
  if (!ref || !VALID.test(ref.code || '') || Date.now() - Number(ref.at || 0) > DAYS * 86400000) return null;
  return ref.code;
}

/** Na abertura de qualquer página: lê ?ref=, guarda, conta um clique por código por dia e limpa a URL. */
export function captureCreatorRef() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('ref');
  if (!raw) return;
  params.delete('ref');
  const rest = params.toString();
  history.replaceState(null, '', location.pathname + (rest ? `?${rest}` : '') + location.hash);
  const code = raw.trim().toUpperCase();
  if (!VALID.test(code)) return;
  write(KEY, { code, at: Date.now() });
  const today = new Date().toISOString().slice(0, 10);
  const clicked = read(CLICKED) || {};
  if (clicked[code] === today) return;
  clicked[code] = today;
  write(CLICKED, clicked);
  api('/creators/click', { method: 'POST', body: { code } }).catch(() => {});
}
