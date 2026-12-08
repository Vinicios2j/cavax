// Gera as miniaturas dos estilos (assets/images/sim/<tipo>-<estilo>.jpg) a partir de capturas REAIS das prévias.
// Uso: servidor local do site em http://localhost:8098 e:  node qa/sim/thumbs.cjs [url-base]
// Playwright vem do repositório cavax-back (devDependency): NODE_PATH=../cavax-back/node_modules
const path = require('path');
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8098';
const OUT = path.join(__dirname, '..', '..', 'assets', 'images', 'sim');
const TYPES = ['landing-express', 'landing-premium', 'institucional', 'personalizado', 'portfolio', 'blog', 'loja-express', 'loja-premium', 'catalogo', 'agendamento', 'cardapio', 'imobiliario', 'cursos'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.375 });
  const p = await ctx.newPage();
  for (const t of TYPES) for (const s of ['imersivo', 'moderno', 'hibrido']) {
    await p.goto(`${BASE}/loja/modelos/demo/?tipo=${t}&estilo=${s}`, { waitUntil: 'load' });
    await p.evaluate(() => document.querySelector('.cx-badge')?.remove());
    await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(OUT, `${t}-${s}.jpg`), type: 'jpeg', quality: 78 });
  }
  await b.close();
  console.log('ok');
})();
