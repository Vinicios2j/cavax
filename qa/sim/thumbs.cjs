// Gera as miniaturas dos estilos (assets/images/sim/<tipo>-<estilo>.jpg) a partir de capturas REAIS das prévias.
// Uso: servidor local do site em http://localhost:8098 e:  node qa/sim/thumbs.cjs [url-base]
// Playwright vem do repositório cavax-back (devDependency): NODE_PATH=../cavax-back/node_modules
// Com --segmentos: gera as miniaturas da central de apresentação (assets/images/sim/seg/<segmento>/<tipo>-<estilo>.jpg),
// com o conteúdo demonstrativo de cada segmento (oficina, assistência, barbearia, saúde, alimentação, varejo).
const path = require('path');
const { chromium } = require('playwright');
const BASE = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'http://localhost:8098';
const SEGMENT_MODE = process.argv.includes('--segmentos');
const OUT = path.join(__dirname, '..', '..', 'assets', 'images', 'sim');
const TYPES = ['landing-express', 'landing-premium', 'institucional', 'personalizado', 'portfolio', 'blog', 'loja-express', 'loja-premium', 'catalogo', 'agendamento', 'cardapio', 'imobiliario', 'cursos'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.375 });
  const p = await ctx.newPage();
  if (SEGMENT_MODE) {
    const { pathToFileURL } = require('url');
    const fs = require('fs');
    const { SEGMENTS, demoTypesFor } = await import(pathToFileURL(path.join(__dirname, '..', '..', 'assets', 'js', 'lib', 'presentation-data.js')).href);
    for (const seg of SEGMENTS) {
      const dir = path.join(OUT, 'seg', seg.demo);
      fs.mkdirSync(dir, { recursive: true });
      for (const t of demoTypesFor(seg)) for (const s of ['imersivo', 'moderno', 'hibrido']) {
        await p.goto(`${BASE}/loja/modelos/demo/?tipo=${t}&estilo=${s}&seg=${seg.demo}&vitrine=1`, { waitUntil: 'load' });
        await p.evaluate(() => document.querySelector('.cx-badge')?.remove());
        await p.waitForTimeout(1200);
        await p.screenshot({ path: path.join(dir, `${t}-${s}.jpg`), type: 'jpeg', quality: 78 });
      }
    }
    await b.close();
    console.log('ok');
    return;
  }
  for (const t of TYPES) for (const s of ['imersivo', 'moderno', 'hibrido']) {
    await p.goto(`${BASE}/loja/modelos/demo/?tipo=${t}&estilo=${s}`, { waitUntil: 'load' });
    await p.evaluate(() => document.querySelector('.cx-badge')?.remove());
    await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(OUT, `${t}-${s}.jpg`), type: 'jpeg', quality: 78 });
  }
  await b.close();
  console.log('ok');
})();
