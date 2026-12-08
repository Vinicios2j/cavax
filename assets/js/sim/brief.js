// Simulador de sites — validação do briefing e da marca (tudo local: nada é enviado a servidor).
//
// Texto: limitado e sem controles; vai para a prévia só como TEXTO (textContent), nunca como HTML.
// Logo: só PNG, JPEG ou WebP conferidos pelos bytes iniciais (não pela extensão), até 5 MB e 4000 px.
// SVG e URLs remotas não são aceitos. A imagem é lida no navegador e passada à prévia como Blob.
import { SEGMENTS, OBJECTIVES } from './registry.js?v=6f2a035a16';

export const LIMITS = { name: 60, description: 280, service: 48, services: 6, logoBytes: 5 * 1024 * 1024, logoPx: 4000 };
const SEG = new Set(SEGMENTS.map((s) => s.key));
const OBJ = new Set(OBJECTIVES.map((o) => o.key));
const ANSWERS = {
  itemsCount: ['poucos', 'medio', 'muitos'],
  bookingReal: ['sim', 'nao'],
  filters: ['sim', 'nao'],
  studentArea: ['sim', 'nao'],
  editContent: ['sim', 'nao'],
  login: ['sim', 'nao'],
  whatsapp: ['sim', 'nao'],
  pages: ['1', 'ate4', 'ate6', 'ate10', 'mais'],
  sections: ['ate5', 'ate10', 'mais']
};

/** Remove controles, normaliza espaços e corta no limite. */
export function cleanText(value, max) {
  return String(value ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u001F\u007F​-‏‪-‮⁦-⁩]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export const isHex = (v) => /^#[0-9a-fA-F]{6}$/.test(String(v || ''));

/** Perfil limpo e seguro. Campos desconhecidos são descartados. */
export function sanitizeProfile(input = {}) {
  const segment = SEG.has(input.segment) ? input.segment : 'outro';
  const objectives = [...new Set((Array.isArray(input.objectives) ? input.objectives : []).filter((o) => OBJ.has(o)))].slice(0, 5);
  const answers = {};
  for (const [k, allowed] of Object.entries(ANSWERS)) if (allowed.includes(input.answers?.[k])) answers[k] = input.answers[k];
  const services = (Array.isArray(input.services) ? input.services : String(input.services || '').split(/[\n,;]+/))
    .map((s) => cleanText(s, LIMITS.service))
    .filter(Boolean)
    .slice(0, LIMITS.services);
  const fallback = SEGMENTS.find((s) => s.key === segment).palette;
  const colors = (Array.isArray(input.colors) ? input.colors : []).slice(0, 3);
  const palette = [0, 1, 2].map((i) => (isHex(colors[i]) ? colors[i].toUpperCase() : fallback[i]));
  const budget = Number(input.budgetMaxCents);
  return {
    name: cleanText(input.name, LIMITS.name),
    segment,
    segmentOther: segment === 'outro' ? cleanText(input.segmentOther, 40) : '',
    description: cleanText(input.description, LIMITS.description),
    services,
    objectives,
    primary: objectives.includes(input.primary) ? input.primary : objectives[0] || null,
    answers,
    colors: palette,
    budgetMaxCents: Number.isFinite(budget) && budget > 0 && budget < 1e9 ? Math.round(budget) : null
  };
}

/** Tipo real da imagem pelos bytes iniciais. */
export function sniffImage(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}

/** Valida o arquivo do logo. Retorna { ok, type, error }. Dimensões são conferidas ao decodificar. */
export function checkLogoBytes(bytes, size) {
  if (!size) return { ok: false, error: 'Arquivo vazio.' };
  if (size > LIMITS.logoBytes) return { ok: false, error: 'O logo pode ter até 5 MB.' };
  const type = sniffImage(bytes);
  if (!type) return { ok: false, error: 'Use um logo em PNG, JPEG ou WebP.' };
  return { ok: true, type };
}

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** Cor de texto legível sobre um fundo. */
export const textOn = (bg) => (contrast(bg, '#111111') >= contrast(bg, '#FFFFFF') ? '#111111' : '#FFFFFF');

const toHex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

/**
 * Paleta sugerida a partir dos pixels do logo (RGBA): cor dominante saturada como destaque,
 * a mais escura como base e um tom claro derivado como superfície. Pura (testável).
 */
export function paletteFromPixels(data, fallback) {
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 128) continue;
    const r = data[i] >> 4, g = data[i + 1] >> 4, b = data[i + 2] >> 4;
    const k = (r << 8) | (g << 4) | b;
    buckets.set(k, (buckets.get(k) || 0) + 1);
  }
  if (!buckets.size) return fallback;
  const colors = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k]) => [((k >> 8) & 15) * 17, ((k >> 4) & 15) * 17, (k & 15) * 17]);
  const sat = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);
  const light = ([r, g, b]) => (r + g + b) / 3;
  const accent = [...colors].sort((a, b) => sat(b) - sat(a))[0];
  const dark = [...colors].sort((a, b) => light(a) - light(b))[0];
  const accentHex = sat(accent) > 40 ? toHex(...accent) : fallback[2];
  const darkHex = light(dark) < 90 ? toHex(...dark) : fallback[0];
  const surface = toHex(...accent.map((v) => 245 - (245 - v) * 0.08));
  return [darkHex, surface, accentHex];
}
