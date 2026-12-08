// Página /hospedagem/: valores e disponibilidade vêm da API (o HTML traz a versão estática para leitura e SEO).
import { loadCatalog, planCardHtml, openSubscribe } from './lib/hosting.js?v=c3569e4f36';

const grid = document.querySelector('[data-host-plans]');
const soon = document.querySelector('[data-host-soon]');
let catalog = null;
const cycle = () => document.querySelector('input[name="hostCycle"]:checked')?.value || 'monthly';

function render() {
  if (!catalog?.plans?.length) return;
  grid.innerHTML = catalog.plans.map((p) => planCardHtml(p, cycle(), { salesEnabled: catalog.salesEnabled && p.status === 'published' })).join('');
}

document.querySelectorAll('input[name="hostCycle"]').forEach((r) => r.addEventListener('change', () => (catalog ? render() : null)));
grid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-subscribe]');
  if (btn && !btn.disabled) openSubscribe({ plan: btn.dataset.subscribe, cycle: cycle(), opener: btn });
});

loadCatalog()
  .then((data) => {
    catalog = data;
    if (soon) soon.hidden = Boolean(data.salesEnabled);
    render();
    const wanted = new URLSearchParams(location.search).get('plano');
    if (data.salesEnabled && wanted && data.plans.some((p) => p.slug === wanted)) openSubscribe({ plan: wanted, cycle: cycle() });
  })
  .catch(() => null); // sem API: fica a versão estática (contratação "em breve")
