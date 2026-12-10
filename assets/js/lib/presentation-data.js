// Dados da central de apresentação (/apresentacao/): segmentos da prospecção ligados aos segmentos de
// demonstração do simulador. Sem DOM, para ser usado também pelos testes e pelo gerador de miniaturas.
import { TYPES } from '../sim/registry.js?v=cddd92630b';

// Segmentos atendidos na prospecção → segmentos de demonstração do simulador.
export const SEGMENTS = [
  { key: 'oficina', label: 'Oficina mecânica', short: 'Oficinas', sim: ['oficina'], demo: 'oficina', noun: 'minha oficina', icon: 'M15 4a5 5 0 0 0-4.6 6.9L4 17.3a2 2 0 0 0 2.7 2.7l6.4-6.4A5 5 0 0 0 20 9l-3 2-2.5-.5L14 8z' },
  { key: 'assistencia', label: 'Assistência técnica', short: 'Assistências', sim: ['assistencia'], demo: 'assistencia', noun: 'minha assistência técnica', icon: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2' },
  { key: 'beleza', label: 'Barbearia e salão', short: 'Barbearias e salões', sim: ['barbearia', 'beleza'], demo: 'barbearia', noun: 'minha barbearia/salão', icon: 'M7 7a2.5 2.5 0 1 0 .1 0M7 17a2.5 2.5 0 1 0 .1 0M9 8.5l11 7M9 15.5l11-7' },
  { key: 'clinica', label: 'Clínica', short: 'Clínicas', sim: ['saude'], demo: 'saude', noun: 'minha clínica', icon: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10zM12 9v5M9.5 11.5h5' },
  { key: 'restaurante', label: 'Restaurante', short: 'Restaurantes', sim: ['alimentacao'], demo: 'alimentacao', noun: 'meu restaurante', icon: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 1.5-3 4-3 7h3' },
  { key: 'loja', label: 'Loja comercial', short: 'Lojas', sim: ['varejo', 'moda'], demo: 'varejo', noun: 'minha loja', icon: 'M4 8h16l-1 12H5zM8 8V6a4 4 0 0 1 8 0v2' }
];

/** Tipos de site com produto à venda (não futuros) que atendem ao segmento, do mais simples ao mais completo. */
export function demoTypesFor(seg) {
  return Object.entries(TYPES)
    .filter(([, t]) => !t.future && t.segments.some((s) => seg.sim.includes(s)))
    .sort((a, b) => a[1].tier - b[1].tier)
    .map(([k]) => k);
}

/** Miniatura real da demonstração no segmento (gerada por qa/sim/thumbs.cjs --segmentos). */
export const thumbUrl = (seg, type, style) => `/assets/images/sim/seg/${seg.demo}/${type}-${style}.jpg`;

// ---------- Atendimento (dados do cliente só no navegador do representante) ----------

/** Telefone brasileiro para o wa.me: "55" + DDD + número (10 ou 11 dígitos). null se inválido. */
export function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length !== 10 && d.length !== 11) return null;
  const ddd = Number(d.slice(0, 2));
  if (ddd < 11 || ddd > 99 || d[2] === '0' || d[2] === '1') return null;
  if (d.length === 11 && d[2] !== '9') return null;
  return `55${d}`;
}

/** "5511912345678" → "(11) 91234-5678". */
export function formatPhone(n) {
  const d = String(n || '').replace(/^55/, '');
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d;
}

export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';

/** Saudação do representante para o cliente. */
export function greeting(client) {
  const n = firstName(client?.name);
  return `Olá${n ? `, ${n}` : ''}! Aqui é da CAVAX.`;
}

/**
 * Resumo da reunião para o WhatsApp do cliente: modelos e produtos vistos (com links e os valores do dia).
 * demos: [{ title, url }]; products: [{ name, price, pix, url }] (price/pix já formatados).
 */
export function buildSummary({ client, segment, demos = [], products = [], origin }) {
  const L = [greeting(client) + (client?.company ? ` Obrigado pela conversa sobre a ${client.company}.` : ' Obrigado pela conversa.')];
  if (demos.length) {
    L.push('', 'Modelos de site que vimos (demonstrações com empresas fictícias):');
    demos.forEach((d) => L.push(`• ${d.title}: ${new URL(d.url, origin).href}`));
  }
  if (products.length) {
    L.push('', 'Produtos e valores de hoje:');
    products.forEach((p) => L.push(`• ${p.name}: ${p.price}${p.pix ? ` ou ${p.pix} no PIX` : ''} — ${new URL(p.url, origin).href}`));
  }
  if (!demos.length && !products.length) L.push('', `Modelos de site${segment ? ` para ${segment.short.toLowerCase()}` : ''}: ${new URL('/loja/modelos/', origin).href}`);
  L.push('', `Todas as soluções: ${new URL('/loja/', origin).href}`, 'Qualquer dúvida, é só me chamar por aqui.');
  return L.join('\n');
}
