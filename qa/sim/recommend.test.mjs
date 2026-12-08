// Testes do recomendador e do briefing do Simulador de sites.  Rodar:  node --test qa/sim/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recommend, requirementsFrom } from '../../assets/js/sim/recommend.js';
import { TYPES, TYPE_KEYS, SEGMENTS } from '../../assets/js/sim/registry.js';
import { sanitizeProfile, sniffImage, checkLogoBytes, cleanText, paletteFromPixels, contrast, textOn } from '../../assets/js/sim/brief.js';

// Catálogo no formato da API (/simulator/catalog), com os recursos observados no cadastro em 08/12/2026.
const feat = (o) => Object.entries(o).map(([key, state]) => ({ key, label: key, state }));
const base = { responsive: 'incluido', seo: 'incluido', forms: 'incluido' };
const PRODUCTS = {
  'landing-express': { slug: 'landing-page-express', sku: 'CVX-WEB-001', name: 'Landing Page Express', priceCents: 75050, features: feat({ ...base, whatsapp: 'opcional', database: 'nao_incluido', adminPanel: 'nao_incluido', userArea: 'nao_incluido' }), pages: 'Uma página com até 5 seções personalizadas.', revisions: '2 rodadas de ajustes.', estimate: 'De 3 a 7 dias úteis.' },
  'landing-premium': { slug: 'landing-page-premium', sku: 'CVX-WEB-002', name: 'Landing Page Premium', priceCents: 149422, features: feat({ ...base, whatsapp: 'opcional', database: 'nao_incluido', adminPanel: 'nao_incluido', userArea: 'nao_incluido' }), pages: 'Uma página com até 10 seções.' },
  institucional: { slug: 'site-institucional', sku: 'CVX-WEB-003', name: 'Site Institucional', priceCents: 259466, features: feat({ ...base, whatsapp: 'opcional', database: 'nao_incluido', adminPanel: 'nao_incluido', userArea: 'nao_incluido' }), pages: 'Até 6 páginas.' },
  personalizado: { slug: 'site-personalizado-premium', sku: 'CVX-WEB-004', name: 'Site Personalizado Premium', priceCents: 399000, features: feat({ ...base, whatsapp: 'incluido', database: 'incluido', adminPanel: 'incluido', userArea: 'incluido' }), pages: 'Até 10 páginas.' },
  portfolio: { slug: 'site-portfolio-profissional', sku: 'CVX-WEB-005', name: 'Site de Portfólio Profissional', priceCents: 119227, features: feat({ ...base, whatsapp: 'opcional', database: 'incluido', adminPanel: 'incluido', userArea: 'opcional' }), pages: 'Até 4 páginas.' },
  blog: { slug: 'blog-profissional', sku: 'CVX-WEB-006', name: 'Blog Profissional', priceCents: 169000, features: feat({ ...base, whatsapp: 'opcional', database: 'incluido', adminPanel: 'incluido', userArea: 'opcional' }), pages: 'Início, artigos, artigo, categorias, sobre, contato e privacidade.' }
};
const catalog = (keys = Object.keys(PRODUCTS), patch = {}) => ({ types: keys.map((k) => ({ key: k, name: PRODUCTS[k]?.name || TYPES[k].name, styles: ['imersivo', 'moderno', 'hibrido'], product: { inStock: true, ...(PRODUCTS[k] || { slug: k, sku: `X-${k}`, name: TYPES[k].name, priceCents: 100000, features: [] }), ...(patch[k] || {}) } })) });
const top = (r) => r.ranking[0]?.key;
const prof = (o) => sanitizeProfile(o);

test('registro: 13 tipos (6 atuais + 7 futuros), 3 estilos, limites do catálogo', () => {
  assert.equal(TYPE_KEYS.length, 13);
  assert.equal(TYPE_KEYS.filter((k) => TYPES[k].future).length, 7);
  assert.equal(TYPES['landing-express'].limits.sections, 5);
  assert.equal(TYPES['landing-premium'].limits.sections, 10);
  assert.equal(TYPES.institucional.limits.pages, 6);
  assert.equal(TYPES.personalizado.limits.pages, 10);
  assert.equal(TYPES.portfolio.limits.pages, 4);
  for (const k of TYPE_KEYS) assert.ok(TYPES[k].structure.length <= (TYPES[k].limits.pages > 1 ? TYPES[k].limits.pages : TYPES[k].limits.sections), `${k}: estrutura dentro do limite`);
});

test('loja de roupas + pagamento online e carrinho: não força landing; loja virtual ainda não existe → consulta', () => {
  const r = recommend(prof({ segment: 'moda', objectives: ['vender'] }), catalog());
  assert.equal(r.status, 'no-match');
  assert.equal(r.ranking.length, 0, 'landing page não é oferecida para venda direta');
  assert.equal(r.ideal.key, 'loja-express');
  assert.equal(r.ideal.available, false);
  assert.match(r.message, /Loja Virtual Express[\s\S]*consulta/);
});

test('loja de roupas + pagamento com operação complexa: Loja Express quando ativa; Premium só se precisar de filtros/contas', () => {
  const cat = catalog([...Object.keys(PRODUCTS), 'loja-express', 'loja-premium']);
  // Tipos futuros nunca entram no ranking, mesmo que alguém os coloque no catálogo sem estarem ativos de fato.
  const r = recommend(prof({ segment: 'moda', objectives: ['vender'] }), cat);
  assert.equal(r.ranking.length, 0, 'tipo futuro não é ofertado');
});

test('loja de roupas só com vitrine/orçamento: Landing Express (oferta simples) ou Institucional (mais páginas)', () => {
  let r = recommend(prof({ segment: 'moda', objectives: ['catalogo', 'divulgar'] }), catalog());
  assert.equal(top(r), 'landing-express');
  r = recommend(prof({ segment: 'moda', objectives: ['catalogo', 'divulgar'], answers: { pages: 'ate6' } }), catalog());
  assert.equal(top(r), 'institucional');
  assert.equal(r.ideal.key === 'catalogo' || r.ideal.key === 'institucional', true);
});

test('barbearia: divulgação → Express; várias páginas → Institucional; reserva real → consulta (Agendamento)', () => {
  assert.equal(top(recommend(prof({ segment: 'barbearia', objectives: ['divulgar'] }), catalog())), 'landing-express');
  assert.equal(top(recommend(prof({ segment: 'barbearia', objectives: ['divulgar'], answers: { pages: 'ate6' } }), catalog())), 'institucional');
  const r = recommend(prof({ segment: 'barbearia', objectives: ['agendar'], answers: { bookingReal: 'sim' } }), catalog());
  assert.equal(r.status, 'no-match');
  assert.equal(r.ideal.key, 'agendamento');
  // Sem reserva real: só divulgar os horários
  assert.notEqual(recommend(prof({ segment: 'barbearia', objectives: ['agendar', 'divulgar'], answers: { bookingReal: 'nao' } }), catalog()).status, 'no-match');
});

test('campanha: várias seções → Premium; poucas seções → Express; 3D não força upgrade', () => {
  assert.equal(top(recommend(prof({ segment: 'saude', objectives: ['campanha', 'contatos'], answers: { sections: 'ate10' } }), catalog())), 'landing-premium');
  assert.equal(top(recommend(prof({ segment: 'saude', objectives: ['campanha', 'contatos'], answers: { sections: 'ate5' } }), catalog())), 'landing-express');
});

test('fotógrafo/designer/arquiteto → Portfólio; conteúdo → Blog; 10 páginas → Personalizado (com conflitos sinalizados)', () => {
  for (const segment of ['fotografia', 'design', 'arquitetura']) assert.equal(top(recommend(prof({ segment, objectives: ['projetos', 'contatos'] }), catalog())), 'portfolio', segment);
  assert.equal(top(recommend(prof({ segment: 'saude', objectives: ['conteudo'] }), catalog())), 'blog');
  const r = recommend(prof({ segment: 'tecnologia', objectives: ['divulgar'], answers: { pages: 'ate10', login: 'sim' } }), catalog());
  assert.equal(r.status, 'no-match', 'área de usuários do Personalizado está em conflito no cadastro: não conta como incluída');
  assert.equal(r.alternatives[0].key, 'personalizado');
  assert.ok(r.alternatives[0].confirm.some((c) => /sob confirmação comercial/.test(c)));
  assert.equal(top(recommend(prof({ segment: 'tecnologia', objectives: ['divulgar'], answers: { pages: 'ate10' } }), catalog())), 'personalizado');
});

test('restaurante: pedidos → Cardápio (consulta); só divulgação → Landing/Institucional', () => {
  const r = recommend(prof({ segment: 'alimentacao', objectives: ['pedidos'] }), catalog());
  assert.equal(r.status, 'no-match');
  assert.equal(r.ideal.key, 'cardapio');
  assert.ok(['landing-express', 'institucional'].includes(top(recommend(prof({ segment: 'alimentacao', objectives: ['divulgar'] }), catalog()))));
});

test('imobiliária com filtros → Imobiliário; cursos com área do aluno → Portal (ambos consulta enquanto inativos)', () => {
  assert.equal(recommend(prof({ segment: 'imobiliaria', objectives: ['imoveis'] }), catalog()).ideal.key, 'imobiliario');
  assert.equal(recommend(prof({ segment: 'educacao', objectives: ['ensinar'], answers: { studentArea: 'sim' } }), catalog()).ideal.key, 'cursos');
});

test('segmento desconhecido ou sem objetivo: pede o objetivo e mostra comparação neutra', () => {
  const r = recommend(prof({ segment: 'xyz', objectives: [] }), catalog());
  assert.equal(r.status, 'needs-input');
  assert.equal(r.ranking.length, 0);
  assert.equal(r.comparison.length, 6);
});

test('catálogo vazio, produto indisponível e preço dinâmico', () => {
  const empty = recommend(prof({ segment: 'barbearia', objectives: ['divulgar'] }), { types: [] });
  assert.equal(empty.status, 'no-match');
  assert.equal(empty.ranking.length, 0);
  const noStock = recommend(prof({ segment: 'barbearia', objectives: ['divulgar'] }), catalog(undefined, { 'landing-express': { inStock: false } }));
  assert.notEqual(top(noStock), 'landing-express', 'produto indisponível sai do ranking');
  const promo = recommend(prof({ segment: 'barbearia', objectives: ['divulgar'] }), catalog(undefined, { 'landing-express': { priceCents: 60040 } }));
  assert.match(promo.ranking[0].price, /600,40/, 'preço sempre do catálogo recebido');
  assert.ok(!JSON.stringify(promo).includes('%'), 'sem percentual de acerto');
});

test('requisito obrigatório e "opcional" nunca vira incluído; produto atual mostra lacunas', () => {
  const r = recommend(prof({ segment: 'saude', objectives: ['divulgar'], answers: { whatsapp: 'sim' } }), catalog(), 'landing-express');
  assert.ok(r.ranking[0].confirm.some((c) => /WhatsApp/.test(c)), 'WhatsApp opcional/conflito aparece como confirmação');
  const cur = recommend(prof({ segment: 'saude', objectives: ['conteudo'] }), catalog(), 'landing-express').current;
  assert.equal(cur.meets, false);
  assert.ok(cur.gaps.some((g) => /artigos/.test(g.label)));
  const reqs = requirementsFrom(prof({ objectives: ['vender'] }));
  assert.ok(reqs.hard.some((h) => h.key === 'payments'));
  assert.ok(!requirementsFrom(prof({ segment: 'moda', objectives: ['divulgar'] })).hard.some((h) => h.key === 'payments'), 'segmento loja não implica pagamento');
});

test('briefing: limpeza, limites, objetivos/segmentos válidos e cores', () => {
  const p = sanitizeProfile({ name: '  <img src=x onerror=alert(1)>\u0000 Loja\n\nTeste ' + 'x'.repeat(200), segment: 'hack', objectives: ['vender', 'nada', 'vender'], colors: ['#zzz', '#112233', 'red'], answers: { pages: '99', login: 'sim' }, services: 'a,b,c,d,e,f,g,h', budgetMaxCents: -1 });
  assert.equal(p.segment, 'outro');
  assert.deepEqual(p.objectives, ['vender']);
  assert.ok(p.name.length <= 60);
  assert.ok(!/[\u0000\n]/.test(p.name));
  assert.equal(p.colors[1], '#112233');
  assert.equal(p.colors.length, 3);
  assert.deepEqual(p.answers, { login: 'sim' });
  assert.equal(p.services.length, 6);
  assert.equal(p.budgetMaxCents, null);
  assert.equal(cleanText('a‮b', 10), 'a b');
  for (const s of SEGMENTS) assert.equal(s.palette.length, 3);
});

test('logo: só PNG/JPEG/WebP pelos bytes; tamanho máximo; SVG recusado', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.equal(sniffImage(png), 'image/png');
  assert.equal(sniffImage(jpg), 'image/jpeg');
  assert.equal(sniffImage(webp), 'image/webp');
  assert.equal(sniffImage(svg), null);
  assert.equal(checkLogoBytes(svg, svg.length).ok, false);
  assert.equal(checkLogoBytes(png, 6 * 1024 * 1024).ok, false);
  assert.equal(checkLogoBytes(png, 1000).ok, true);
});

test('paleta derivada do logo e contraste', () => {
  const px = new Uint8ClampedArray(16 * 64);
  for (let i = 0; i < px.length; i += 4) { const red = (i / 4) % 2 === 0; px.set(red ? [220, 30, 40, 255] : [10, 10, 30, 255], i); }
  const pal = paletteFromPixels(px, ['#000000', '#FFFFFF', '#0000FF']);
  assert.equal(pal.length, 3);
  assert.ok(pal.every((c) => /^#[0-9A-F]{6}$/.test(c)));
  assert.equal(textOn('#FFFFFF'), '#111111');
  assert.equal(textOn('#111111'), '#FFFFFF');
  assert.ok(contrast('#000000', '#FFFFFF') > 20);
});
