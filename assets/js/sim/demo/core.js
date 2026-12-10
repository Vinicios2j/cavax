/* Simulador — NÚCLEO DA PRÉVIA (roda isolado num iframe sandbox, sem acesso ao site, cookies ou API).
 * - Monta tudo com createElement/textContent: nada digitado pelo cliente vira HTML.
 * - Recebe {kind:'render'} da página pai (postMessage) e devolve {kind:'ready'|'nav'}.
 * - Ações (formulários, carrinho, agendamento, login) são SIMULADAS na memória: nada é enviado. */
(function () {
  'use strict';
  var C = window.CXContent, A = window.CXArt;

  // ------------------------------------------------------------------ construtor seguro de elementos
  function h(tag, attrs) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    for (var k in attrs) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'vars') for (var p in v) el.style.setProperty(p, v[p]);
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === undefined || c === null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }

  var money = function (c) { return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };

  // ------------------------------------------------------------------ estado (só memória)
  var DEFAULT_SEG = { 'landing-express': 'barbearia', 'landing-premium': 'saude', institucional: 'juridico', personalizado: 'tecnologia', portfolio: 'fotografia', blog: 'fitness', 'loja-express': 'moda', 'loja-premium': 'varejo', catalogo: 'arquitetura', agendamento: 'beleza', cardapio: 'alimentacao', imobiliario: 'imobiliaria', cursos: 'educacao' };
  var DEFAULT_PAL = { barbearia: ['#1C1917', '#F5F0E6', '#B45309'], saude: ['#0F4C5C', '#F2F8F7', '#2BA59B'], juridico: ['#14213D', '#F5F3EE', '#A6894B'], tecnologia: ['#0B1220', '#EEF3FF', '#3B82F6'], fotografia: ['#111111', '#F4F1EC', '#9C6B3F'], fitness: ['#101418', '#EEF2F0', '#22C55E'], moda: ['#1F2A44', '#E8D5C4', '#C2593F'], varejo: ['#1E293B', '#F8FAFC', '#EA580C'], arquitetura: ['#2E3532', '#EFEDE7', '#8A9A5B'], beleza: ['#4A2C3A', '#FBF1EE', '#D9839B'], alimentacao: ['#3B1F14', '#FFF4E6', '#E4572E'], imobiliaria: ['#123B33', '#F3F6F4', '#D49A3A'], educacao: ['#1D3557', '#F1FAEE', '#E76F51'], oficina: ['#1B1F24', '#F2F3F5', '#E0A100'], assistencia: ['#0F1B2D', '#F1F5FA', '#1E88E5'] };
  // Vitrine (central de apresentação): marca FICTÍCIA por segmento, sempre identificada como fictícia no rodapé.
  var FICTIONAL = { moda: ['Atelier Aurora', 'Moda autoral'], barbearia: ['Navalha Nobre', 'Barbearia clássica'], beleza: ['Lumina Estética', 'Beleza e bem-estar'], saude: ['Clínica Vitalis', 'Cuidado integrado'], alimentacao: ['Brasa & Prosa', 'Cozinha de verdade'], fotografia: ['Lente Viva', 'Estúdio fotográfico'], arquitetura: ['Traço Norte', 'Arquitetura e interiores'], design: ['Estúdio Prisma', 'Design e criação'], juridico: ['Valença & Rocha', 'Advocacia e consultoria'], imobiliaria: ['Morada Nova', 'Imóveis'], educacao: ['Instituto Saber+', 'Cursos e formação'], fitness: ['Pulso Fit', 'Treino e performance'], oficina: ['Torque Prime', 'Auto center'], assistencia: ['Voltix', 'Assistência técnica'], tecnologia: ['Nexo Digital', 'Tecnologia para empresas'], pet: ['Patas & Cia', 'Pet shop e veterinária'], varejo: ['Ponto Central', 'Loja e conveniência'], outro: ['Marca Exemplo', 'Empresa fictícia'] };
  // Marcas parceiras da vitrine: nomes inventados (nenhuma marca real).
  var PARTNERS = [['NORTEK', 'circle'], ['Vexa', 'tri'], ['ORBIA', 'ring'], ['Lumen & Co', 'square'], ['KARVO', 'diamond'], ['Solara', 'sun'], ['fluxo', 'wave'], ['ATRIA', 'tri'], ['Monteverde', 'ring'], ['PIXEL9', 'square']];
  var S = { type: null, style: 'moderno', page: null, param: null, brand: null, cart: [], fav: {}, extra: {}, disposers: [], logoUrl: null };

  var HEX = /^#[0-9a-fA-F]{6}$/;
  function cleanStr(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }

  /** Marca segura a partir do que veio da página pai (validado de novo aqui). */
  function brandFrom(type, b) {
    b = b && typeof b === 'object' ? b : {};
    var segKey = C.segments[b.segment] ? b.segment : DEFAULT_SEG[type] || 'outro';
    var seg = C.segments[segKey];
    var pal = Array.isArray(b.colors) && b.colors.length === 3 && b.colors.every(function (c) { return HEX.test(c); }) ? b.colors : (DEFAULT_PAL[segKey] || ['#1F2937', '#F9FAFB', '#2563EB']);
    var services = Array.isArray(b.services) ? b.services.map(function (s) { return cleanStr(s, 48); }).filter(Boolean).slice(0, 6) : [];
    var name = cleanStr(b.name, 60);
    var fict = !name && b.showcase === true ? FICTIONAL[segKey] || FICTIONAL.outro : null;
    return {
      custom: Boolean(name),
      fictional: Boolean(fict),
      tagline: fict ? fict[1] : '',
      name: name || (fict ? fict[0] : 'Sua Marca'),
      segment: segKey,
      seg: seg,
      description: cleanStr(b.description, 280) || (fict ? seg.lead : ''),
      services: services,
      palette: pal,
      logo: b.logo instanceof Blob && /^image\/(png|jpeg|webp)$/.test(b.logo.type) && b.logo.size <= 5 * 1024 * 1024 ? b.logo : null
    };
  }

  // Serviços: os do cliente primeiro (com descrição neutra), completados com os do segmento.
  function services(brand) {
    var list = brand.services.map(function (t) { return [t, 'Descrição do serviço a definir com você no projeto.']; });
    brand.seg.services.forEach(function (s) { if (list.length < 6 && !list.some(function (x) { return x[0].toLowerCase() === s[0].toLowerCase(); })) list.push(s); });
    return list.slice(0, 6);
  }

  // ------------------------------------------------------------------ cores e tema
  function lum(hex) { var c = [1, 3, 5].map(function (i) { var v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function on(bg) { return ratio(bg, '#111111') >= ratio(bg, '#FFFFFF') ? '#111111' : '#FFFFFF'; }
  /** Aproxima a cor `c` do texto `ink` até ter contraste mínimo sobre todos os fundos (cor de destaque legível). */
  function legible(c, ink, bgs, min) {
    for (var t = 0; t <= 1.001; t += 0.05) { var m = A.mix(c, ink, t); if (bgs.every(function (b) { return ratio(m, b) >= min; })) return m; }
    return ink;
  }
  /**
   * Tema com valores FINAIS (sem variável apontando para variável): todo texto tem contraste conferido
   * aqui, qualquer que seja a paleta escolhida pelo cliente.
   */
  function theme(brand, style) {
    var p = brand.palette, root = document.documentElement;
    var dark = lum(p[0]) < lum(p[1]) ? p[0] : p[1], light = dark === p[0] ? p[1] : p[0];
    var imm = style === 'imersivo';
    var bg = imm ? dark : light;
    var alt = imm ? A.mix(dark, '#ffffff', 0.1) : A.mix(light, dark, 0.06);
    var ink = on(bg);
    var surface = imm ? A.mix(dark, '#ffffff', 0.12) : style === 'moderno' ? A.mix(light, '#ffffff', 0.3) : '#ffffff';
    var sInk = on(surface);
    // Destaque usado como fundo de botões: escurece só o necessário para o texto ter 4,5:1.
    var c3 = p[2];
    for (var i = 0; i < 20 && Math.max(ratio(c3, '#111111'), ratio(c3, '#FFFFFF')) < 4.6; i++) c3 = A.mix(p[2], '#000000', (i + 1) * 0.05);
    var vars = {
      '--c1': dark, '--c2': light, '--c3': c3, '--on1': on(dark), '--on2': on(light), '--on3': on(c3),
      '--bg': bg, '--alt': alt, '--ink': ink, '--surface': surface, '--surface-ink': sInk,
      '--line': A.mix(bg, ink, 0.18), '--muted': legible(A.mix(ink, bg, 0.3), ink, [bg, alt], 4.6),
      '--c3t': legible(c3, ink, [bg, alt], 4.6), '--c3s': legible(c3, sInk, [surface], 4.6),
      '--c3f': legible(c3, on(dark), [dark], 4.6), '--foot-muted': legible(A.mix(on(dark), dark, 0.32), on(dark), [dark], 4.6),
      '--c1-soft': A.mix(dark, light, 0.12), '--c3-soft': A.mix(c3, '#ffffff', 0.85)
    };
    for (var k in vars) root.style.setProperty(k, vars[k]);
    root.setAttribute('data-style', style);
  }

  // ------------------------------------------------------------------ utilidades de interface
  var live;
  function toast(msg) {
    if (!live) { live = h('div', { class: 'cx-toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(live); }
    live.textContent = msg;
    live.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { live.classList.remove('show'); }, 3200);
  }
  var SIM = 'Simulação: nada foi enviado. Na versão final, esta ação será configurada com você.';

  function img(brand, o) {
    o = o || {};
    var motif = o.motif || brand.seg.motif;
    return h('figure', { class: 'cx-img ' + (o.cls || '') }, A.art(motif, brand.palette, { seed: o.seed || 0, ratio: o.ratio, mode: o.mode, label: o.label || 'Ilustração de exemplo' }));
  }

  /** Bloco 3D: WebGL quando disponível; senão a ilustração 2D (fallback) — nunca as duas. */
  function stage(brand, sceneName, o) {
    o = o || {};
    var box = h('div', { class: 'cx-stage ' + (o.cls || ''), role: 'img', 'aria-label': o.label || 'Cena 3D ilustrativa' });
    var start = function () {
      var inst = window.CXGL && !S.extra.noGL ? window.CXGL.mount(box, sceneName, brand.palette, { onLost: fallback }) : null;
      if (inst) { S.disposers.push(inst.dispose); box.classList.add('is-3d'); } else fallback();
    };
    function fallback() { box.classList.remove('is-3d'); box.classList.add('is-2d'); if (!box.querySelector('svg')) box.appendChild(A.art(brand.seg.motif, brand.palette, { seed: 3, ratio: 1, label: o.label })); }
    // Carregamento preguiçoso: a cena só nasce quando entra na tela.
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '200px' });
      setTimeout(function () { io.observe(box); }, 0);
      S.disposers.push(function () { io.disconnect(); });
    } else setTimeout(start, 0);
    if (o.note) box.appendChild(h('span', { class: 'cx-stage-note', text: o.note }));
    return box;
  }

  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs) { var n = document.createElementNS(NS, name); for (var k in attrs) n.setAttribute(k, String(attrs[k])); return n; }
  /** Emblema da marca fictícia: forma em degradê com o ícone do segmento (desenho próprio). */
  var emblemId = 0;
  function emblem(brand) {
    var p = brand.palette, id = 'em' + (++emblemId), c3 = getComputedStyle(document.documentElement).getPropertyValue('--c3').trim() || p[2];
    var svg = svgEl('svg', { viewBox: '0 0 48 48', class: 'cx-emblem', 'aria-hidden': 'true', focusable: 'false' });
    var lg = svgEl('linearGradient', { id: id, x1: '0', y1: '0', x2: '1', y2: '1' });
    lg.appendChild(svgEl('stop', { offset: '0', 'stop-color': A.mix(c3, '#ffffff', 0.25) }));
    lg.appendChild(svgEl('stop', { offset: '1', 'stop-color': A.mix(c3, '#000000', 0.35) }));
    var defs = svgEl('defs', {}); defs.appendChild(lg); svg.appendChild(defs);
    var shapes = ['M24 2l19 11v22L24 46 5 35V13z', 'M8 4h32a4 4 0 0 1 4 4v20c0 10-9 16-20 18C13 44 4 38 4 28V8a4 4 0 0 1 4-4z', 'M24 2a22 22 0 1 1 0 44 22 22 0 0 1 0-44z', 'M12 2h24l10 10v24L36 46H12L2 36V12z'];
    var k = brand.segment.length % shapes.length;
    svg.appendChild(svgEl('path', { d: shapes[k], fill: 'url(#' + id + ')' }));
    svg.appendChild(svgEl('path', { d: shapes[k], fill: 'none', stroke: '#ffffff', 'stroke-opacity': '.35', 'stroke-width': '1.2', transform: 'translate(4.8 4.8) scale(.8)' }));
    var g = svgEl('g', { transform: 'translate(11 11) scale(.54)', fill: 'none', stroke: on(c3.length === 7 ? c3 : p[2]), 'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    g.appendChild(svgEl('path', { d: A.MOTIF[brand.seg.motif] || A.MOTIF.star }));
    svg.appendChild(g);
    return svg;
  }
  /** Faixa de "marcas parceiras" (nomes inventados) — só na vitrine. */
  function partners(brand) {
    var start = brand.segment.length % PARTNERS.length, list = [];
    for (var i = 0; i < 5; i++) list.push(PARTNERS[(start + i * 3) % PARTNERS.length]);
    var glyph = { circle: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', tri: 'M12 3l10 18H2z', ring: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', square: 'M4 4h16v16H4z', diamond: 'M12 2l10 10-10 10L2 12z', sun: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 1v3M12 20v3M1 12h3M20 12h3', wave: 'M2 14c3-6 6-6 10 0s7 6 10 0' };
    return h('div', { class: 'cx-partners' }, h('p', { class: 'cx-partners-cap', text: 'Marcas parceiras (nomes fictícios)' }),
      h('ul', { class: 'cx-partners-row' }, list.map(function (pt, i) {
        var s = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
        s.appendChild(svgEl('path', { d: glyph[pt[1]], fill: pt[1] === 'wave' || pt[1] === 'sun' ? 'none' : 'currentColor', stroke: 'currentColor', 'stroke-width': pt[1] === 'wave' || pt[1] === 'sun' ? 2.4 : 0, 'fill-rule': 'evenodd' }));
        return h('li', { class: 'cx-partner p' + (i % 3) }, s, h('span', { text: pt[0] }));
      })));
  }

  // Ícones de linha para topo/rodapé (desenho próprio).
  var ICO = { phone: 'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z', clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2', mail: 'M3 6h18v12H3zM3 7l9 6 9-6', pin: 'M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', insta: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.5 6.5h.01', face: 'M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z', wa: 'M20.5 11.6a8.4 8.4 0 0 1-12.3 7.5L3.5 20.5l1.4-4.5a8.4 8.4 0 1 1 15.6-4.4z', yt: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9v6l5-3z' };
  function ico(name) { var s = svgEl('svg', { viewBox: '0 0 24 24', class: 'cx-ico', 'aria-hidden': 'true', focusable: 'false' }); s.appendChild(svgEl('path', { d: ICO[name] })); return s; }
  function socials() {
    return h('ul', { class: 'cx-social', 'aria-label': 'Redes sociais (exemplo)' }, [['insta', 'Instagram'], ['face', 'Facebook'], ['wa', 'WhatsApp'], ['yt', 'YouTube']].map(function (s) { return h('li', { title: s[1] + ' (exemplo)' }, ico(s[0]), h('span', { class: 'sr', text: s[1] + ' (exemplo)' })); }));
  }

  function logoEl(brand, cls) {
    if (brand.logo) {
      if (!S.logoUrl) S.logoUrl = URL.createObjectURL(brand.logo);
      return h('img', { class: 'cx-logo-img ' + (cls || ''), src: S.logoUrl, alt: brand.name, width: 120, height: 40 });
    }
    var initials = brand.name.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    if (brand.fictional) return h('span', { class: 'cx-logo cx-logo-fict ' + (cls || '') }, emblem(brand), h('span', { class: 'cx-logo-text' }, h('span', { class: 'cx-logo-name', text: brand.name }), h('span', { class: 'cx-logo-tag', text: brand.tagline })));
    return h('span', { class: 'cx-logo ' + (cls || '') }, h('span', { class: 'cx-logo-mark', 'aria-hidden': 'true', text: initials }), h('span', { class: 'cx-logo-name', text: brand.name }));
  }

  function btn(label, onClick, cls, attrs) { var a = attrs || {}; a.class = 'cx-btn ' + (cls || ''); a.type = a.type || 'button'; a.onclick = onClick; return h('button', a, label); }
  function link(label, page, param, cls) { return h('a', { href: '#' + page, class: cls || '', onclick: function (e) { e.preventDefault(); go(page, param); } }, label); }

  function faq(items) {
    return h('div', { class: 'cx-faq' }, items.map(function (q) { return h('details', {}, h('summary', { text: q[0] }), h('p', { text: q[1] })); }));
  }

  /** Formulário demonstrativo: valida no navegador e só simula o envio. */
  function form(fields, submit, done) {
    var f = h('form', { class: 'cx-form', novalidate: true });
    fields.forEach(function (fd, i) {
      var id = 'f' + Math.random().toString(36).slice(2, 8) + i;
      var input = fd.type === 'textarea' ? h('textarea', { id: id, name: fd.name, rows: 3, maxlength: 600, required: fd.required, placeholder: fd.ph || '' })
        : fd.type === 'select' ? h('select', { id: id, name: fd.name, required: fd.required }, fd.options.map(function (o) { return h('option', { value: o }, o); }))
        : h('input', { id: id, name: fd.name, type: fd.type || 'text', required: fd.required, maxlength: 120, autocomplete: 'off', placeholder: fd.ph || '' });
      f.appendChild(h('div', { class: 'cx-field' + (fd.wide ? ' wide' : '') }, h('label', { for: id, text: fd.label + (fd.required ? ' *' : '') }), input, h('p', { class: 'cx-err', 'aria-live': 'polite' })));
    });
    f.appendChild(h('div', { class: 'cx-field wide' }, h('button', { class: 'cx-btn primary', type: 'submit' }, submit), h('p', { class: 'cx-fine', text: 'Formulário de demonstração: nenhum dado sai do seu navegador.' })));
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var okAll = true;
      f.querySelectorAll('input,textarea,select').forEach(function (inp) {
        var err = inp.parentNode.querySelector('.cx-err');
        var bad = inp.required && !inp.value.trim() ? 'Preencha este campo.' : inp.type === 'email' && inp.value && !/^\S+@\S+\.\S+$/.test(inp.value) ? 'E-mail inválido.' : '';
        err.textContent = bad; inp.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) okAll = false;
      });
      if (!okAll) { var first = f.querySelector('[aria-invalid="true"]'); if (first) first.focus(); return; }
      f.reset();
      toast(SIM);
      if (done) done();
    });
    return f;
  }

  function modal(title, body) {
    var d = h('dialog', { class: 'cx-modal', 'aria-label': title },
      h('div', { class: 'cx-modal-head' }, h('h2', { text: title }), h('button', { class: 'cx-icon-btn', type: 'button', 'aria-label': 'Fechar', onclick: function () { d.close(); } }, '×')),
      body);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    document.body.appendChild(d);
    d.showModal();
    return d;
  }

  function section(id, title, body, o) {
    o = o || {};
    return h('section', { class: 'cx-sec ' + (o.cls || ''), id: 'sec-' + id, 'data-sec': id, 'aria-labelledby': 'h-' + id },
      h('div', { class: 'cx-wrap' }, o.kicker ? h('p', { class: 'cx-kicker', text: o.kicker }) : null, h('h2', { class: 'cx-h2', id: 'h-' + id, text: title }), o.lead ? h('p', { class: 'cx-lead', text: o.lead }) : null, body));
  }

  // ------------------------------------------------------------------ casca do site (cabeçalho/rodapé) por estilo
  function shell(ctx, main) {
    var b = ctx.brand, pages = ctx.pages.filter(function (p) { return p.nav !== false; });
    var navId = 'nav-' + Math.random().toString(36).slice(2, 7);
    var toggle = h('button', { class: 'cx-menu-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': navId, onclick: function () { var open = toggle.getAttribute('aria-expanded') === 'true'; toggle.setAttribute('aria-expanded', String(!open)); nav.classList.toggle('open', !open); } }, h('span', { class: 'sr', text: 'Menu' }), h('span', { class: 'cx-burger', 'aria-hidden': 'true' }));
    var closeMenu = function () { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); };
    var nav = h('nav', { class: 'cx-nav', id: navId, 'aria-label': 'Navegação do site' }, ctx.anchors
      ? ctx.anchors.map(function (a) { return h('a', { href: '#sec-' + a[0], onclick: function (e) { e.preventDefault(); closeMenu(); var t = document.getElementById('sec-' + a[0]); if (t) { t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } } }, a[1]); })
      : pages.map(function (p) {
        var a = link(p.label, p.id, null, p.id === ctx.page ? 'active' : '');
        if (p.id === ctx.page) a.setAttribute('aria-current', 'page');
        return a;
      }));
    var cta = ctx.cta ? btn(ctx.cta.label, ctx.cta.onClick, 'primary cx-head-cta') : null;
    var header = h('header', { class: 'cx-header' }, h('div', { class: 'cx-wrap cx-head-row' }, h('a', { href: '#' + ctx.pages[0].id, class: 'cx-brand', onclick: function (e) { e.preventDefault(); go(ctx.pages[0].id); } }, logoEl(b)), toggle, nav, cta, ctx.headExtra || null));
    var fake = b.fictional;
    var contactInfo = [['phone', fake ? '(00) 0000-0000' : 'Seu telefone'], ['mail', fake ? 'contato@exemplo.com.br' : 'Seu e-mail'], ['pin', fake ? 'Rua Exemplo, 123 · Centro' : 'Seu endereço'], ['clock', 'Seg a sex · 8h às 18h']];
    var topbar = ctx.style === 'imersivo' ? null : h('div', { class: 'cx-topbar' }, h('div', { class: 'cx-wrap cx-topbar-row' },
      h('p', {}, ico('phone'), h('span', { text: contactInfo[0][1] }), h('span', { class: 'cx-top-sep', 'aria-hidden': 'true', text: '·' }), ico('clock'), h('span', { text: contactInfo[3][1] })),
      socials()));
    var navLinks = ctx.anchors ? ctx.anchors.map(function (a) { return h('a', { href: '#sec-' + a[0], onclick: function (e) { e.preventDefault(); var t = document.getElementById('sec-' + a[0]); if (t) t.scrollIntoView(); } }, a[1]); }) : pages.slice(0, 6).map(function (p) { return link(p.label, p.id); });
    var news = h('form', { class: 'cx-news', novalidate: true, onsubmit: function (e) { e.preventDefault(); var i = news.querySelector('input'); if (!/^\S+@\S+\.\S+$/.test(i.value)) { i.setAttribute('aria-invalid', 'true'); i.focus(); return; } i.value = ''; i.setAttribute('aria-invalid', 'false'); toast(SIM); } },
      h('label', { for: 'cx-news-mail', text: 'Receba novidades' }),
      h('div', { class: 'cx-news-row' }, h('input', { id: 'cx-news-mail', type: 'email', placeholder: 'seu@email.com', autocomplete: 'off', maxlength: 120 }), h('button', { class: 'cx-btn primary', type: 'submit' }, 'Assinar')));
    var credit = h('p', { class: 'cx-credit' }, h('span', { text: 'Site desenvolvido por' }), h('img', { src: '/assets/images/cavax-logo.webp', alt: 'CAVAX', width: 96, height: 38, decoding: 'async' }));
    var footer = h('footer', { class: 'cx-footer' },
      h('div', { class: 'cx-wrap cx-foot-grid' },
        h('div', { class: 'cx-foot-brand' }, logoEl(b, 'small'), h('p', { class: 'cx-fine', text: b.description || b.seg.lead }), socials()),
        h('nav', { class: 'cx-foot-col', 'aria-label': 'Rodapé' }, h('h2', { text: 'Navegação' }), navLinks),
        h('div', { class: 'cx-foot-col' }, h('h2', { text: 'Serviços' }), h('ul', {}, services(b).slice(0, 5).map(function (x) { return h('li', { text: x[0] }); }))),
        h('div', { class: 'cx-foot-col' }, h('h2', { text: 'Contato' }), h('ul', { class: 'cx-foot-contact' }, contactInfo.map(function (c) { return h('li', {}, ico(c[0]), h('span', { text: c[1] })); }))),
        h('div', { class: 'cx-foot-col cx-foot-news' }, news)),
      h('div', { class: 'cx-foot-bottom' }, h('div', { class: 'cx-wrap cx-foot-bottom-row' },
        h('p', { class: 'cx-fine', text: '© ' + new Date().getFullYear() + ' ' + b.name + '. ' + (b.custom ? 'Conteúdo de demonstração montado com os dados que você informou.' : 'Marca e conteúdo fictícios, só para demonstração.') }),
        credit)));
    return [h('a', { class: 'cx-skip', href: '#cx-main', text: 'Pular para o conteúdo' }), topbar, header, h('main', { id: 'cx-main', tabindex: '-1' }, main), footer];
  }

  // ------------------------------------------------------------------ roteador e renderização
  var FAM = {};
  function go(page, param) {
    S.page = page; S.param = param == null ? null : param;
    render();
    window.scrollTo(0, 0);
    var m = document.getElementById('cx-main');
    if (m) m.focus({ preventScroll: true });
  }

  function cleanup() {
    S.disposers.splice(0).forEach(function (d) { try { d(); } catch (e) { /* já liberado */ } });
    document.querySelectorAll('dialog').forEach(function (d) { d.remove(); });
  }

  function render() {
    var t = window.CXTypes[S.type];
    if (!t) return;
    cleanup();
    var fam = FAM[t.family];
    var ctx = { type: S.type, typeInfo: t, style: S.style, brand: S.brand, page: null, param: S.param, h: h, S: S, go: go };
    ctx.pages = fam.pages(ctx);
    if (!ctx.pages.some(function (p) { return p.id === S.page; })) { S.page = ctx.pages[0].id; S.param = null; }
    ctx.page = S.page;
    document.documentElement.setAttribute('data-family', t.family);
    document.documentElement.setAttribute('data-type', S.type);
    document.documentElement.setAttribute('data-page', S.page);
    var main = fam.render(ctx);
    var root = document.getElementById('cx-root');
    root.replaceChildren.apply(root, shell(ctx, main).filter(Boolean));
    document.title = ctx.pages.find(function (p) { return p.id === S.page; }).label + ' · ' + S.brand.name + ' (prévia)';
    var info = { kind: 'nav', page: S.page, pages: ctx.pages.length, sections: root.querySelectorAll('main [data-sec]').length };
    root.setAttribute('data-pages', String(info.pages));
    root.setAttribute('data-sections', String(info.sections));
    if (window.parent !== window) window.parent.postMessage(info, '*');
    tilt(root);
  }

  /** Profundidade 3D: cartões inclinam e ganham brilho seguindo o ponteiro (desligado com movimento reduzido/toque). */
  function tilt(root) {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelectorAll('.cx-card, .cx-gal-item, .cx-hero-card, .cx-post, .cx-person, .cx-prod, .cx-prop').forEach(function (el) {
      el.classList.add('cx-tilt');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  function start(msg) {
    var t = window.CXTypes[msg.type];
    if (!t) return;
    var styleOk = ['imersivo', 'moderno', 'hibrido'].indexOf(msg.style) >= 0 ? msg.style : 'moderno';
    if (S.logoUrl) { URL.revokeObjectURL(S.logoUrl); S.logoUrl = null; }
    var keepPage = msg.type === S.type && typeof msg.page === 'string' ? msg.page : (typeof msg.page === 'string' ? msg.page : null);
    S.type = msg.type; S.style = styleOk; S.brand = brandFrom(msg.type, msg.brand);
    S.extra.noGL = Boolean(msg.noGL);
    S.page = keepPage; S.param = null;
    theme(S.brand, styleOk);
    render();
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || typeof d !== 'object' || d.kind !== 'render' || typeof d.type !== 'string') return;
    start(d);
  });

  // Prévia aberta diretamente (QA local): ?tipo=&estilo= ; em produção a página pai controla tudo.
  function boot() {
    var badge = h('p', { class: 'cx-badge', 'aria-label': 'Prévia demonstrativa, não é o projeto final' }, 'Prévia demonstrativa • não é o projeto final');
    document.body.appendChild(badge);
    var q = new URLSearchParams(location.search);
    if (window.parent === window && q.get('tipo')) start({ type: q.get('tipo'), style: q.get('estilo'), brand: { segment: q.get('seg') || undefined, showcase: q.get('vitrine') === '1' }, noGL: q.get('gl') === '0' });
    else if (window.parent !== window) window.parent.postMessage({ kind: 'ready' }, '*');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.addEventListener('pagehide', cleanup);

  window.CX = { h: h, add: add, partners: partners, ico: ico, money: money, toast: toast, SIM: SIM, img: img, stage: stage, logoEl: logoEl, btn: btn, link: link, faq: faq, form: form, modal: modal, section: section, services: services, go: go, render: render, state: S, families: FAM, content: C };
})();
