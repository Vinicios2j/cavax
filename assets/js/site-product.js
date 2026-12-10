// Página do produto no site estático: /loja/produto/?p=slug, carregada da API.
// As condições comerciais vêm do painel (nada é inventado aqui): o que não foi informado aparece como "Sob consulta".
import { api, escapeHtml, assetUrl, categoryUrl, formatBRL } from './lib/api.js?v=fc19d30e4b';
import { priceHtml, breadcrumbsHtml, setMeta, errorBox } from './lib/render.js?v=8be96b72de';
import { mountInstallments } from './lib/installments.js?v=2938c6da6d';
import { STYLES } from './sim/registry.js?v=cddd92630b';

const root = document.querySelector('[data-product-root]');
const slug = (new URLSearchParams(location.search).get('p') || '').trim().toLowerCase();
const WHATSAPP = '5521999287921';

const DELIVERY_ICON = { digital: '⚡', servico: '🛠️' };
const STATE_ICON = {
  incluido: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  sim: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  nao_incluido: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  opcional: '<path d="M12 6v12M6 12h12"/>',
  nao_aplicavel: '<path d="M6 12h12"/>',
  consulta: '<path d="M9.5 9.2a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1.9-1.1 1.6v.6"/><path d="M12 17.2v.1"/>',
  info: '<circle cx="12" cy="12" r="2.2"/>'
};
const STATE_TEXT = { incluido: 'Incluído', nao_incluido: 'Não incluído', opcional: 'Opcional', nao_aplicavel: 'Não se aplica', consulta: 'Sob consulta', info: '' };

const icon = (state) => `<svg class="c-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${STATE_ICON[state] || STATE_ICON.info}</svg>`;
const multiline = (v) => escapeHtml(v).replace(/\n/g, '<br>');
const group = (c, key) => c.groups.find((g) => g.key === key);

/** Lista de itens (rótulo → valor) com ícone de situação. */
function itemsHtml(items, { cards = false } = {}) {
  if (!items?.length) return '';
  return `<ul class="${cards ? 'c-cards' : 'c-list'}" role="list">${items
    .map((i) => `<li class="c-item st-${escapeHtml(i.state)}">${icon(i.state)}<span class="c-label">${escapeHtml(i.label)}</span><span class="c-value">${i.state === 'info' ? multiline(i.value) : escapeHtml(i.value)}</span></li>`)
    .join('')}</ul>`;
}

function section(id, title, body, intro = '') {
  if (!body) return '';
  return `<section class="c-section" id="${id}" aria-labelledby="${id}-t"><div class="c-section-head"><h2 id="${id}-t">${title}</h2>${intro ? `<p>${intro}</p>` : ''}</div>${body}</section>`;
}

function paymentSummary(p) {
  const pay = p.commercial?.payment || {};
  if (pay.installmentsEnabled === false) return 'Pagamento à vista no cartão ou no PIX.';
  if (pay.installmentsEnabled === true) return `Cartão de crédito em até ${Number(pay.maxInstallments)}x${pay.interestLabel ? ` · ${escapeHtml(pay.interestLabel)}` : ''}, digitado no site em campos seguros do Mercado Pago.`;
  return 'PIX ou cartão de crédito, digitado no site em campos seguros do Mercado Pago.';
}

function commercialHtml(p) {
  const c = p.commercial;
  if (!c || (!c.configured && !c.required)) return '';
  const technical = group(c, 'technical');
  const delivery = group(c, 'delivery');
  const hosting = group(c, 'hosting');
  const domain = group(c, 'domain');
  const support = group(c, 'support');
  const ownership = group(c, 'ownership');
  const costs = group(c, 'costs');
  const deliveryItems = (delivery?.items || []).filter((i) => i.key !== 'approval' && i.key !== 'completion');
  const longDelivery = (delivery?.items || []).filter((i) => i.key === 'approval' || i.key === 'completion');
  const supportShort = (support?.items || []).filter((i) => !['covered', 'notCovered', 'extras'].includes(i.key));
  const supportLong = (support?.items || []).filter((i) => ['covered', 'notCovered', 'extras'].includes(i.key));
  const nav = [
    ['incluido', 'O que está incluído', technical?.items?.length],
    ['como-funciona', 'Como funciona', delivery],
    ['hospedagem', 'Hospedagem e domínio', hosting || domain],
    ['suporte', 'Suporte', support],
    ['propriedade', 'Propriedade e acessos', ownership],
    ['custos', 'Custos adicionais', costs?.items?.length],
    ['perguntas', 'Perguntas frequentes', c.faq.length],
    ['contratar', 'Contratar', true]
  ].filter((n) => n[2]);

  return `
    <nav class="c-nav" aria-label="Seções do produto"><div class="c-nav-track">${nav.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</div></nav>
    ${!c.complete && c.required ? '<p class="c-alert" role="note">Algumas condições deste produto ainda estão em definição e aparecem como "Sob consulta". Fale com a equipe antes de contratar.</p>' : ''}
    ${section('incluido', 'O que está incluído', itemsHtml(technical?.items, { cards: true }), 'Recursos e entregáveis deste produto. O que aparece como "Sob consulta" ainda não está definido para este pacote.')}
    ${section(
      'como-funciona',
      'Como funciona o desenvolvimento',
      delivery
        ? `${itemsHtml(deliveryItems)}
          <ol class="c-timeline">${(delivery.stages || [])
            .map((s, i) => `<li><span class="c-step" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><div><strong>${escapeHtml(s.title)}</strong>${s.description ? `<p>${escapeHtml(s.description)}</p>` : ''}</div></li>`)
            .join('')}</ol>
          ${longDelivery.map((i) => `<div class="c-note"><h3>${escapeHtml(i.label)}</h3><p>${multiline(i.value)}</p></div>`).join('')}`
        : ''
    )}
    ${section(
      'hospedagem',
      'Hospedagem e domínio',
      hosting || domain
        ? `<div class="c-two">${hosting ? `<div class="c-card"><h3>Hospedagem</h3>${itemsHtml(hosting.items)}</div>` : ''}${domain ? `<div class="c-card"><h3>Domínio</h3>${itemsHtml(domain.items)}</div>` : ''}</div>`
        : '',
      'Se estão incluídos, por quanto tempo, quem administra e quais custos existem depois.'
    )}
    ${section(
      'suporte',
      'Suporte e manutenção',
      support ? `${itemsHtml(supportShort)}${supportLong.length ? `<div class="c-two">${supportLong.map((i) => `<div class="c-card"><h3>${escapeHtml(i.label)}</h3><p>${multiline(i.value)}</p></div>`).join('')}</div>` : ''}` : ''
    )}
    ${section('propriedade', 'Propriedade e acessos', ownership ? itemsHtml(ownership.items) : '', 'Seus direitos sobre o projeto, o código-fonte e as credenciais, conforme as condições deste produto.')}
    ${section('custos', 'Custos adicionais', costs?.items?.length ? itemsHtml(costs.items) : '', 'Custos que não estão no preço e podem existir, conforme o projeto.')}
    ${section(
      'perguntas',
      'Perguntas frequentes',
      c.faq.length ? `<div class="c-faq">${c.faq.map((q) => `<details><summary>${escapeHtml(q.question)}</summary><p>${multiline(q.answer)}</p></details>`).join('')}</div>` : ''
    )}`;
}

function ctaHtml(p) {
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Olá, CAVAX! Tenho dúvidas sobre o produto "${p.name}".`)}`;
  return `<section class="c-section c-cta" id="contratar" aria-labelledby="contratar-t">
    <div>
      <h2 id="contratar-t">Contratar ${escapeHtml(p.name)}</h2>
      ${priceHtml(p)}
      <p class="c-pay">${paymentSummary(p)}</p>
      <ul class="c-trust" role="list">
        <li>${icon('incluido')}Pagamento processado pelo Mercado Pago (a CAVAX não guarda dados de cartão)</li>
        <li>${icon('incluido')}Contrato digital: resumo das condições para leitura e aceite antes de pagar</li>
        <li>${icon('incluido')}Acompanhamento do pedido na sua conta</li>
      </ul>
      <p class="c-docs">Antes de contratar, leia os <a href="/termos-de-compra/">Termos de compra</a>, a política de <a href="/trocas-e-devolucoes/">Trocas, cancelamento e reembolso</a> e a <a href="/privacidade/">Política de privacidade</a>.</p>
    </div>
    <div class="c-cta-actions">
      ${p.inStock ? '<button class="btn btn-primary" type="button" data-buy-now>Adicionar ao carrinho <span aria-hidden="true">↗</span></button>' : ''}
      <a class="btn btn-ghost" href="${escapeHtml(wa)}" target="_blank" rel="noopener">Tirar dúvidas no WhatsApp<span class="sr-only"> (abre em nova aba)</span></a>
    </div>
  </section>`;
}

function render(p) {
  const images = (p.images || []).map((img) => ({ ...img, url: assetUrl(img.url) }));
  const crumbs = [{ name: 'Início', path: '/' }, { name: 'Loja', path: '/loja/' }];
  if (p.category) crumbs.push({ name: p.category.name, path: categoryUrl(p.category.slug) });
  crumbs.push({ name: p.name, path: location.pathname + location.search });
  const max = Math.min(99, Number(p.stock) || 0);
  const pay = p.commercial?.payment || {};
  const highlights = (group(p.commercial || { groups: [] }, 'technical')?.items || []).filter((i) => i.state === 'incluido').slice(0, 4);
  const estimate = (group(p.commercial || { groups: [] }, 'delivery')?.items || []).find((i) => i.key === 'estimate' && i.state === 'info');
  root.innerHTML = `
    ${breadcrumbsHtml(crumbs)}
    <div class="product-detail">
      <div class="gallery" data-gallery>
        <div class="gallery-main">
          ${images.length
            ? `<img src="${escapeHtml(images[0].url)}" alt="${escapeHtml(images[0].alt || p.name)}" width="${Number(images[0].width) || 800}" height="${Number(images[0].height) || 800}" data-gallery-main fetchpriority="high">`
            : '<span class="product-placeholder large">CAVAX</span>'}
        </div>
        ${images.length > 1 ? `<div class="gallery-thumbs" role="list">${images
          .map((img, i) => `<button type="button" role="listitem" class="gallery-thumb" data-src="${escapeHtml(img.url)}" data-alt="${escapeHtml(img.alt || '')}" aria-label="Ver imagem ${i + 1} de ${images.length}"${i === 0 ? ' aria-current="true"' : ''}><img src="${escapeHtml(img.url)}" alt="" loading="lazy" width="96" height="96"></button>`)
          .join('')}</div>` : ''}
      </div>
      <div class="product-info">
        ${p.category ? `<a class="product-category" href="${categoryUrl(p.category.slug)}">${escapeHtml(p.category.name)}</a>` : ''}
        <h1>${escapeHtml(p.name)}</h1>
        <p class="product-sku">SKU: ${escapeHtml(p.sku)}</p>
        ${priceHtml(p)}
        ${pay.offerValidUntil ? `<p class="c-offer">Oferta válida até ${escapeHtml(pay.offerValidUntil.split('-').reverse().join('/'))}</p>` : ''}
        ${p.shortDescription ? `<p class="product-lead">${escapeHtml(p.shortDescription)}</p>` : ''}
        ${highlights.length || estimate ? `<ul class="c-highlights" role="list">${highlights.map((i) => `<li>${icon('incluido')}${escapeHtml(i.label)}</li>`).join('')}${estimate ? `<li>${icon('info')}Prazo estimado: ${escapeHtml(estimate.value)}</li>` : ''}</ul>` : ''}
        <div class="installments" data-installments data-amount="${Number(p.priceCents)}" data-slug="${escapeHtml(p.slug)}" data-max="${Number(pay.maxInstallments) || 0}" data-enabled="${pay.installmentsEnabled === false ? 'false' : 'true'}"></div>
        <p class="availability ${p.inStock ? 'in' : 'out'}">${p.inStock ? (p.productType === 'servico' ? 'Disponível para contratação' : p.stock <= 5 ? `Disponível — últimas ${Number(p.stock)} unidade(s)` : 'Disponível em estoque') : 'Esgotado no momento'}</p>
        ${p.inStock ? `<form class="add-form" data-add-form data-product-id="${Number(p.id)}" data-name="${escapeHtml(p.name)}" data-max="${max}">
          <div class="qty"><label for="qty">Quantidade</label>
            <div class="qty-control"><button type="button" data-qty="-1" aria-label="Diminuir quantidade">−</button><input id="qty" name="quantity" type="number" inputmode="numeric" min="1" max="${max}" value="1"><button type="button" data-qty="1" aria-label="Aumentar quantidade">+</button></div>
          </div>
          <button class="btn btn-primary" type="submit">Adicionar ao carrinho <span aria-hidden="true">↗</span></button>
        </form>` : '<a class="btn btn-outline" href="/#contato">Avise-me / falar com a equipe</a>'}
        ${p.deliveryInfo ? `<p class="delivery-info"><span aria-hidden="true">${DELIVERY_ICON[p.productType] || '📦'}</span> ${escapeHtml(p.deliveryInfo)}</p>` : ''}
        <p class="product-note">O preço e a disponibilidade são confirmados no momento do pedido. Antes de pagar você vê o resumo completo da contratação.</p>
      </div>
    </div>
    ${p.description ? `<section class="product-description" aria-labelledby="descTitle"><h2 id="descTitle">Descrição</h2>${p.description
      .split(/\n{2,}/)
      .map((par) => `<p>${escapeHtml(par)}</p>`)
      .join('')}</section>` : ''}
    ${commercialHtml(p)}
    ${p.commercial && (p.commercial.configured || p.commercial.required) ? ctaHtml(p) : ''}`;
  setMeta({
    title: p.seoTitle || p.name,
    description: (p.seoDescription || p.shortDescription || `${p.name} — Loja CAVAX`).slice(0, 160),
    canonical: `${location.origin}/loja/produto/?p=${encodeURIComponent(p.slug)}`
  });
  root.querySelector('[data-buy-now]')?.addEventListener('click', () => {
    const form = root.querySelector('[data-add-form]');
    form?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    form?.requestSubmit();
  });
  const box = root.querySelector('[data-installments]');
  if (box) mountInstallments(box, { formatBRL });
}

/**
 * Simulador: se este produto tem modelos publicados no painel, mostra "Visualizar modelos de site" (sem tirar o
 * "Adicionar ao carrinho") e, se o cliente voltou do simulador, a referência do estilo escolhido. Não adiciona
 * nada ao carrinho; a referência só pode ser copiada para enviar à equipe.
 */
async function mountSimulator(p) {
  let types;
  try {
    ({ data: { types } } = await api('/simulator/catalog'));
  } catch {
    return; // sem simulador disponível: a página do produto segue igual
  }
  const t = (types || []).find((x) => x.product?.slug === p.slug && x.product?.sku === p.sku);
  if (!t) return;
  const styles = STYLES.filter((s) => Array.isArray(t.styles) && t.styles.includes(s.key));
  if (!styles.length) return;
  const base = `/loja/modelos/?p=${encodeURIComponent(p.slug)}`;
  let choice = null;
  try {
    const c = JSON.parse(sessionStorage.getItem('cavax_sim_choice') || 'null');
    if (c && c.slug === p.slug && styles.some((s) => s.key === c.style) && Date.now() - Number(c.t) < 864e5) choice = c;
  } catch {
    choice = null;
  }
  const label = (k) => STYLES.find((s) => s.key === k)?.label || k;
  const box = document.createElement('section');
  box.className = 'sim-promo';
  box.setAttribute('aria-labelledby', 'simPromoT');
  box.innerHTML = `<h2 id="simPromoT">Visualizar modelos de site</h2>
    <p>Navegue por modelos de demonstração deste produto em ${styles.length} estilo(s) e aplique a sua marca. As prévias são ilustrativas e não alteram preço nem escopo.</p>
    <div class="sim-promo-thumbs">${styles.map((s) => `<a href="${base}&estilo=${s.key}" data-track="sim_thumb_${s.key}"><img src="/assets/images/sim/${escapeHtml(t.key)}-${s.key}.jpg" alt="" width="480" height="300" loading="lazy" decoding="async"><span>${escapeHtml(s.label)}</span></a>`).join('')}</div>
    <a class="btn btn-outline btn-small" href="${base}" data-track="sim_open">Visualizar modelos de site</a>
    ${choice ? `<div class="sim-choice" role="status"><p>Estilo de referência escolhido no simulador: <strong>${escapeHtml(label(choice.style))}</strong></p><button type="button" class="btn btn-ghost btn-small" data-copy-choice>Copiar referência</button><a class="text-link" href="${base}&estilo=${encodeURIComponent(choice.style)}">Trocar</a></div>` : ''}`;
  box.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));
  box.querySelector('[data-copy-choice]')?.addEventListener('click', async (e) => {
    const text = `Referência de modelo (simulador CAVAX): ${p.name} · estilo ${label(choice.style)}`;
    try {
      await navigator.clipboard.writeText(text);
      e.currentTarget.textContent = 'Referência copiada';
    } catch {
      e.currentTarget.textContent = text;
    }
  });
  root.querySelector('.product-info')?.appendChild(box);
  // Ao lado das chamadas comerciais (sem substituir "Adicionar ao carrinho").
  const actions = root.querySelector('.c-cta-actions');
  if (actions) {
    const a = document.createElement('a');
    a.className = 'btn btn-outline';
    a.href = base;
    a.dataset.track = 'sim_open_cta';
    a.textContent = 'Visualizar modelos de site';
    actions.appendChild(a);
  }
}

async function load() {
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) {
    root.innerHTML = errorBox('Produto não encontrado.');
    return;
  }
  try {
    const { data } = await api(`/products/${slug}`);
    render(data);
    // Aviso global de contrato digital (conteúdo em scripts/seo/trust.py): só aparece com um produto carregado.
    const notice = document.querySelector('[data-contract-notice]');
    if (notice) notice.hidden = false;
    mountSimulator(data);
    // Galeria e "adicionar ao carrinho" (mesmo script das páginas do servidor).
    await import('./product.js?v=3b6552c861');
  } catch (error) {
    root.innerHTML = errorBox(error.status === 404 ? 'Produto não encontrado.' : error.message);
    document.title = 'Produto não encontrado | CAVAX';
  }
}

load();
