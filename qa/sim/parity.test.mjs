// Paridade entre o registro do simulador (módulo) e os scripts clássicos da prévia (content.js, types.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { SEGMENTS, TYPES, TYPE_KEYS } from '../../assets/js/sim/registry.js';

const load = (file) => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(new URL(`../../assets/js/sim/demo/${file}`, import.meta.url), 'utf8'), ctx);
  return ctx.window;
};

test('content.js tem conteúdo para todos (e só) os segmentos do registro', () => {
  const { CXContent } = load('content.js');
  assert.deepEqual(Object.keys(CXContent.segments).sort(), SEGMENTS.map((s) => s.key).sort());
  for (const [k, s] of Object.entries(CXContent.segments)) {
    assert.equal(s.hero.length, 3, k);
    assert.ok(s.services.length >= 6 && s.cats.length >= 3 && s.items.length >= 4 && s.articles.length >= 6 && s.projects.length >= 6, k);
    assert.doesNotMatch(JSON.stringify(s), /\d+\s?%|garantid|certificad|depoimento/i, `${k}: sem números, garantias ou depoimentos inventados`);
  }
});

test('types.js: mesmas chaves, família e limites do registro', () => {
  const { CXTypes } = load('types.js');
  assert.deepEqual(Object.keys(CXTypes).sort(), [...TYPE_KEYS].sort());
  for (const k of TYPE_KEYS) {
    assert.equal(CXTypes[k].family, TYPES[k].family, k);
    if (TYPES[k].limits.pages > 1) assert.equal(CXTypes[k].pages, TYPES[k].limits.pages, k);
    else assert.equal(CXTypes[k].sections, TYPES[k].limits.sections, k);
  }
});
