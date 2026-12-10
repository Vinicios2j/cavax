/* Simulador — ILUSTRAÇÕES de autoria própria (SVG montado por código, sem fotos de banco de imagens).
 * Cada imagem é uma composição: fundo em degradê com a paleta da marca + formas + o ícone do setor.
 * Construído com createElementNS (nenhum HTML/SVG vindo do usuário). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  // Ícones de traço (viewBox 0 0 48 48), desenho próprio.
  var MOTIF = {
    shirt: 'M16 8l-9 6 4 8 5-3v21h16V19l5 3 4-8-9-6c-1 3-4 5-8 5s-7-2-8-5z',
    scissors: 'M14 14a5 5 0 1 0 .1 0M14 34a5 5 0 1 0 .1 0M18 17l22 16M18 31l22-16',
    flower: 'M24 24m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M24 20c-6-10 6-10 0 0M28 24c10-6 10 6 0 0M24 28c6 10-6 10 0 0M20 24c-10 6-10-6 0 0M24 30v12',
    heart: 'M24 40S8 30 8 19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21zM24 18v10M19 23h10',
    plate: 'M24 24m-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0M24 24m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M6 8v12M4 8v6a2 2 0 0 0 4 0V8M42 8c-3 3-3 9 0 12v18',
    camera: 'M8 16h8l3-5h10l3 5h8v22H8zM24 27m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
    building: 'M10 42V12l14-6 14 6v30M18 18h4M26 18h4M18 26h4M26 26h4M20 42v-8h8v8M6 42h36',
    pen: 'M10 38l4-12L32 8l8 8-18 18zM14 26l8 8M28 12l8 8M10 38l6-2',
    scale: 'M24 8v32M14 40h20M10 14h28M10 14l-5 12a6 6 0 0 0 10 0zM38 14l-5 12a6 6 0 0 0 10 0z',
    house: 'M8 22L24 9l16 13M12 19v21h24V19M20 40V29h8v11',
    book: 'M8 10c6-2 11-2 16 2 5-4 10-4 16-2v28c-6-2-11-2-16 2-5-4-10-4-16-2zM24 12v28',
    dumbbell: 'M6 20v8M10 16v16M38 16v16M42 20v8M10 24h28',
    wrench: 'M30 8a8 8 0 0 0-7 11L9 33a3 3 0 0 0 4 4l14-14a8 8 0 0 0 11-7l-5 3-4-1-1-4z',
    phone: 'M16 6h16a2 2 0 0 1 2 2v32a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM14 12h20M14 36h20M22 39h4',
    chip: 'M14 14h20v20H14zM20 20h8v8h-8zM18 8v6M24 8v6M30 8v6M18 34v6M24 34v6M30 34v6M8 18h6M8 24h6M8 30h6M34 18h6M34 24h6M34 30h6',
    paw: 'M24 26c-6 0-10 6-10 10 0 3 3 4 5 3s3-1 5-1 3 0 5 1 5 0 5-3c0-4-4-10-10-10zM15 20m-3 0a3 4 0 1 0 6 0a3 4 0 1 0-6 0M33 20m-3 0a3 4 0 1 0 6 0a3 4 0 1 0-6 0M20 13m-3 0a3 4 0 1 0 6 0a3 4 0 1 0-6 0M28 13m-3 0a3 4 0 1 0 6 0a3 4 0 1 0-6 0',
    bag: 'M10 16h28l-2 24H12zM18 16v-3a6 6 0 0 1 12 0v3',
    star: 'M24 6l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z',
    food: 'M10 26h28a14 14 0 0 1-28 0zM24 12c-2 3 2 5 0 8M18 14c-2 3 2 5 0 8M30 14c-2 3 2 5 0 8M8 26h32'
  };

  function el(name, attrs) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, String(attrs[k]));
    return n;
  }
  function mix(a, b, t) {
    var pa = [1, 3, 5].map(function (i) { return parseInt(a.slice(i, i + 2), 16); });
    var pb = [1, 3, 5].map(function (i) { return parseInt(b.slice(i, i + 2), 16); });
    return '#' + pa.map(function (v, i) { return Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0'); }).join('');
  }
  var uid = 0;

  /**
   * art(motif, palette, { seed, ratio, label, mode }) → <svg role="img">
   * mode: 'photo' (composição cheia), 'soft' (clara), 'mono' (só traço).
   */
  function art(motif, palette, o) {
    o = o || {};
    var seed = o.seed || 0;
    var w = 400, hgt = Math.round(400 / (o.ratio || 4 / 3));
    var c1 = palette[0], c2 = palette[1], c3 = palette[2];
    var id = 'g' + (++uid);
    var svg = el('svg', { viewBox: '0 0 ' + w + ' ' + hgt, role: 'img', 'aria-label': o.label || 'Ilustração', preserveAspectRatio: 'xMidYMid slice', class: 'cx-art' });
    var defs = el('defs', {});
    var lg = el('linearGradient', { id: id, x1: seed % 2 ? '0' : '1', y1: '0', x2: seed % 2 ? '1' : '0', y2: '1' });
    var soft = o.mode === 'soft';
    var stops = soft ? [mix(c2, c3, 0.12), mix(c2, '#ffffff', 0.4)] : [mix(c1, c3, 0.15 + (seed % 3) * 0.12), mix(c1, '#000000', 0.25)];
    lg.appendChild(el('stop', { offset: '0', 'stop-color': stops[0] }));
    lg.appendChild(el('stop', { offset: '1', 'stop-color': stops[1] }));
    defs.appendChild(lg);
    svg.appendChild(defs);
    svg.appendChild(el('rect', { width: w, height: hgt, fill: 'url(#' + id + ')' }));
    // Formas de fundo determinísticas pelo seed (variação entre imagens da mesma página).
    var r = function (n) { return ((Math.sin((seed + 1) * 9301 + n * 49297) + 1) / 2); };
    for (var i = 0; i < 4; i++) {
      var cx = r(i) * w, cy = r(i + 7) * hgt, rad = 40 + r(i + 3) * 120;
      svg.appendChild(el('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: rad.toFixed(1), fill: i % 2 ? c3 : (soft ? c1 : c2), opacity: soft ? 0.08 : 0.1 + r(i + 11) * 0.12 }));
    }
    svg.appendChild(el('rect', { x: (w * 0.08).toFixed(1), y: (hgt * (0.62 + r(5) * 0.2)).toFixed(1), width: (w * (0.3 + r(6) * 0.4)).toFixed(1), height: 3, rx: 1.5, fill: c3, opacity: 0.7 }));
    var g = el('g', { transform: 'translate(' + (w / 2 - 60 + (r(8) - 0.5) * 80).toFixed(1) + ' ' + (hgt / 2 - 60).toFixed(1) + ') scale(2.5)', fill: 'none', stroke: soft ? c1 : mix(c2, '#ffffff', 0.3), 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.92 });
    g.appendChild(el('path', { d: MOTIF[motif] || MOTIF.star }));
    svg.appendChild(g);
    return svg;
  }
  window.CXArt = { art: art, MOTIF: MOTIF, mix: mix };
})();
