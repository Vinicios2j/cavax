// Central de apresentação: segmentos, demonstrações e miniaturas coerentes com o simulador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { SEGMENTS, demoTypesFor, thumbUrl } from '../../assets/js/lib/presentation-data.js';
import { SEGMENTS as SIM_SEGMENTS, TYPES } from '../../assets/js/sim/registry.js';

const root = new URL('../../', import.meta.url);
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('assets/js/sim/demo/content.js', root), 'utf8'), ctx);
const CONTENT = ctx.window.CXContent.segments;

test('os 6 segmentos pedidos, cada um ligado a segmentos reais do simulador', () => {
  assert.deepEqual(SEGMENTS.map((s) => s.key), ['oficina', 'assistencia', 'beleza', 'clinica', 'restaurante', 'loja']);
  const known = new Set(SIM_SEGMENTS.map((s) => s.key));
  for (const s of SEGMENTS) {
    assert.ok(s.sim.length && s.sim.every((k) => known.has(k)), s.key);
    assert.ok(CONTENT[s.demo], `${s.key}: conteúdo demonstrativo ${s.demo}`);
    assert.ok(s.sim.includes(s.demo), `${s.key}: a demonstração usa um dos segmentos mapeados`);
    assert.match(s.icon, /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/, `${s.key}: ícone só com comandos de path`);
  }
});

test('demonstrações: só tipos com produto (nunca futuros), pelo menos um por segmento', () => {
  for (const s of SEGMENTS) {
    const list = demoTypesFor(s);
    assert.ok(list.length >= 1, s.key);
    for (const k of list) assert.equal(TYPES[k].future, false, `${s.key}: ${k}`);
  }
});

test('toda demonstração oferecida tem as 3 miniaturas reais do segmento', () => {
  for (const s of SEGMENTS) for (const k of demoTypesFor(s)) for (const st of ['imersivo', 'moderno', 'hibrido']) {
    const file = new URL(`.${thumbUrl(s, k, st)}`, root);
    assert.ok(fs.existsSync(file) && fs.statSync(file).size > 3000, file.pathname);
  }
});

test('conteúdo demonstrativo dos novos segmentos sem números, garantias ou depoimentos', () => {
  for (const k of ['oficina', 'assistencia']) assert.doesNotMatch(JSON.stringify(CONTENT[k]), /\d+\s?%|garantid|certificad|depoimento|clientes satisfeitos/i, k);
});

test('página: noindex, fora do sitemap e de qualquer menu público', () => {
  const html = fs.readFileSync(new URL('apresentacao/index.html', root), 'utf8');
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(fs.readFileSync(new URL('sitemap.xml', root), 'utf8'), /apresentacao/);
  const pages = fs.readdirSync(new URL('.', root), { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith('apresentacao') && !f.startsWith('qa') && !f.includes('node_modules'));
  for (const f of pages) assert.doesNotMatch(fs.readFileSync(new URL(f, root), 'utf8'), /href="\/apresentacao\//, `${f} não aponta para a central`);
  assert.doesNotMatch(html, /unsafe-inline|<script(?![^>]*\bsrc=)[^>]*>/, 'sem script inline');
});

import { normalizePhone, formatPhone, buildSummary, greeting } from '../../assets/js/lib/presentation-data.js';

test('normalizePhone: aceita formatos com DDD e rejeita inválidos', () => {
  for (const ok of ['(11) 91234-5678', '11912345678', '+55 11 91234-5678', '5511912345678', '011 91234-5678', '(21) 3456-7890']) assert.match(normalizePhone(ok), /^55\d{10,11}$/, ok);
  for (const bad of ['', '1234', '91234-5678', '(00) 91234-5678', '(11) 81234-5678', '(11) 0234-5678', 'abc', '119123456789012']) assert.equal(normalizePhone(bad), null, bad);
  assert.equal(formatPhone('5511912345678'), '(11) 91234-5678');
  assert.equal(formatPhone('552134567890'), '(21) 3456-7890');
});

test('buildSummary: saudação, demonstrações identificadas como fictícias, produtos com valores e links absolutos', () => {
  const t = buildSummary({ client: { name: 'Ana Souza', company: 'ACME' }, demos: [{ title: 'Landing', url: '/loja/modelos/demo/?seg=oficina&vitrine=1' }], products: [{ name: 'Site', price: 'R$ 100,00', pix: 'R$ 90,00', url: '/loja/produto/?slug=site' }], origin: 'https://cavax.com.br' });
  assert.match(t, /^Olá, Ana! Aqui é da CAVAX\. Obrigado pela conversa sobre a ACME\./);
  assert.match(t, /fictícias/);
  assert.match(t, /https:\/\/cavax\.com\.br\/loja\/modelos\/demo\/\?seg=oficina&vitrine=1/);
  assert.match(t, /• Site: R\$ 100,00 ou R\$ 90,00 no PIX/);
  assert.equal(greeting(null), 'Olá! Aqui é da CAVAX.');
});
