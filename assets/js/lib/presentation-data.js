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
