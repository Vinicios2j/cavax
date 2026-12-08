/* Simulador — MOTOR 3D próprio em WebGL (sem bibliotecas externas: nada de CDN, ~10 KB).
 * Malhas geradas por código (caixa, esfera, toro, cilindro), luz difusa + especular + contorno, cores da marca.
 * Carregado só nas prévias que usam 3D; pausa fora da tela e com a aba oculta; respeita "reduzir movimento"
 * (desenha um quadro estático); libera GPU ao trocar de estilo (dispose). Sem WebGL → o chamador mostra
 * a ilustração 2D (fallback). */
(function () {
  'use strict';

  // ---------------------------------------------------------------- matemática (mat4 coluna-maior)
  function ident() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function persp(fov, asp, n, f) {
    var t = 1 / Math.tan(fov / 2);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0];
  }
  function trans(x, y, z) { var m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function scale(x, y, z) { var m = ident(); m[0] = x; m[5] = y; m[10] = z; return m; }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function rotZ(a) { var c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function normalMat(m) {
    // inversa transposta do bloco 3x3
    var a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    var A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    var det = a * A + b * B + c * C || 1;
    return [A / det, B / det, C / det, -(b * i - c * h) / det, (a * i - c * g) / det, -(a * h - b * g) / det, (b * f - c * e) / det, -(a * f - c * d) / det, (a * e - b * d) / det];
  }

  // ---------------------------------------------------------------- malhas
  function box() {
    var p = [], n = [];
    var faces = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
    faces.forEach(function (f) {
      var u = f[1] !== 0 ? [1, 0, 0] : [0, 1, 0];
      var v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];
      var corner = function (su, sv) { return [0, 1, 2].map(function (k) { return (f[k] + u[k] * su + v[k] * sv) * 0.5; }); };
      var q = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, -1), corner(1, 1), corner(-1, 1)];
      q.forEach(function (pt) { p.push.apply(p, pt); n.push.apply(n, f); });
    });
    return { p: p, n: n };
  }
  function sphere(seg) {
    seg = seg || 24;
    var p = [], n = [];
    function pt(i, j) { var th = (i / seg) * Math.PI, ph = (j / seg) * Math.PI * 2; return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; }
    for (var i = 0; i < seg; i++) for (var j = 0; j < seg; j++) {
      var a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
      [a, b, c, a, c, d].forEach(function (v) { p.push(v[0] * 0.5, v[1] * 0.5, v[2] * 0.5); n.push(v[0], v[1], v[2]); });
    }
    return { p: p, n: n };
  }
  function torus(R, r, s1, s2) {
    R = R || 0.5; r = r || 0.16; s1 = s1 || 36; s2 = s2 || 14;
    var p = [], n = [];
    function v(i, j) {
      var u = (i / s1) * Math.PI * 2, w = (j / s2) * Math.PI * 2;
      var cx = Math.cos(u) * R, cz = Math.sin(u) * R;
      var nx = Math.cos(u) * Math.cos(w), ny = Math.sin(w), nz = Math.sin(u) * Math.cos(w);
      return { p: [cx + nx * r, ny * r, cz + nz * r], n: [nx, ny, nz] };
    }
    for (var i = 0; i < s1; i++) for (var j = 0; j < s2; j++) {
      var a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
      [a, b, c, a, c, d].forEach(function (q) { p.push.apply(p, q.p); n.push.apply(n, q.n); });
    }
    return { p: p, n: n };
  }
  function cylinder(seg) {
    seg = seg || 32;
    var p = [], n = [];
    for (var i = 0; i < seg; i++) {
      var a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      var x0 = Math.cos(a0) * 0.5, z0 = Math.sin(a0) * 0.5, x1 = Math.cos(a1) * 0.5, z1 = Math.sin(a1) * 0.5;
      var n0 = [Math.cos(a0), 0, Math.sin(a0)], n1 = [Math.cos(a1), 0, Math.sin(a1)];
      [[x0, -0.5, z0, n0], [x1, -0.5, z1, n1], [x1, 0.5, z1, n1], [x0, -0.5, z0, n0], [x1, 0.5, z1, n1], [x0, 0.5, z0, n0]].forEach(function (q) { p.push(q[0], q[1], q[2]); n.push.apply(n, q[3]); });
      [[0, 0.5, 0], [x1, 0.5, z1], [x0, 0.5, z0]].forEach(function (q) { p.push.apply(p, q); n.push(0, 1, 0); });
      [[0, -0.5, 0], [x0, -0.5, z0], [x1, -0.5, z1]].forEach(function (q) { p.push.apply(p, q); n.push(0, -1, 0); });
    }
    return { p: p, n: n };
  }

  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16) / 255; }); }
  function lighten(c, t) { return c.map(function (v) { return v + (1 - v) * t; }); }

  // ---------------------------------------------------------------- cenas por tipo de site
  // Cada nó: g (malha), c (cor), t (posição), r (rotação), s (escala), spin (rad/s em y), bob (flutuação)
  function scene(name, pal) {
    var A = hex(pal[2]), B = hex(pal[0]), C = lighten(hex(pal[1]), 0.1), A2 = lighten(A, 0.35);
    var S = {
      hub: [{ g: 'torus', c: A, s: [2.2, 2.2, 2.2], r: [1.1, 0, 0.3], spin: 0.35 }, { g: 'sphere', c: C, s: [1.1, 1.1, 1.1], bob: 0.08 }, { g: 'box', c: B, t: [1.7, 0.7, -0.4], s: [0.5, 0.5, 0.5], r: [0.6, 0.6, 0], spin: 0.8 }, { g: 'sphere', c: A2, t: [-1.6, -0.6, 0.3], s: [0.45, 0.45, 0.45], bob: 0.12 }, { g: 'box', c: A, t: [-1.2, 1.0, -0.8], s: [0.3, 0.3, 0.3], r: [0.3, 0.9, 0], spin: -0.6 }],
      product: [{ g: 'cylinder', c: C, t: [0, -1.05, 0], s: [2.2, 0.22, 2.2] }, { g: 'cylinder', c: A, t: [0, -0.9, 0], s: [1.7, 0.08, 1.7] }, { g: 'box', c: B, t: [0, 0.05, 0], s: [0.9, 1.3, 0.9], r: [0, 0.5, 0], spin: 0.5, bob: 0.06 }, { g: 'torus', c: A, t: [0, 0.05, 0], s: [1.9, 1.9, 1.9], r: [1.4, 0, 0], spin: 0.3 }, { g: 'sphere', c: A2, t: [1.3, 0.9, 0.2], s: [0.28, 0.28, 0.28], bob: 0.1 }],
      gallery: [-1.6, -0.55, 0.55, 1.6].map(function (x, i) { return { g: 'box', c: i % 2 ? C : A2, t: [x, (i % 2 ? 0.25 : -0.15), -Math.abs(x) * 0.45], s: [0.9, 1.25, 0.05], r: [0, -x * 0.35, 0], bob: 0.05 }; }).concat([{ g: 'box', c: B, t: [0, -1.2, -0.5], s: [4.2, 0.06, 1.2] }, { g: 'sphere', c: A, t: [0, 1.15, 0.2], s: [0.3, 0.3, 0.3], bob: 0.1 }]),
      stack: [0, 1, 2, 3, 4].map(function (i) { return { g: 'box', c: i === 4 ? A : i % 2 ? C : A2, t: [0, -0.8 + i * 0.36, 0], s: [1.9 - i * 0.12, 0.12, 1.3 - i * 0.08], r: [0, i * 0.18, 0], spin: 0.15 + i * 0.03 }; }).concat([{ g: 'sphere', c: B, t: [1.4, 0.9, 0.3], s: [0.35, 0.35, 0.35], bob: 0.1 }]),
      house: [{ g: 'cylinder', c: C, t: [0, -1.0, 0], s: [3.2, 0.12, 3.2] }, { g: 'box', c: A2, t: [0, -0.35, 0], s: [1.6, 1.2, 1.2], spin: 0.3, group: 1 }, { g: 'box', c: A, t: [0, 0.45, 0], s: [1.25, 1.25, 1.3], r: [0, 0, Math.PI / 4], spin: 0.3, group: 1, sq: [1, 0.55, 1] }, { g: 'box', c: B, t: [0.35, -0.6, 0.61], s: [0.3, 0.6, 0.02], spin: 0.3, group: 1 }, { g: 'sphere', c: hex('#5BAA6A'), t: [-1.4, -0.55, 0.6], s: [0.7, 0.7, 0.7] }, { g: 'sphere', c: hex('#4C9A5C'), t: [1.5, -0.65, -0.5], s: [0.5, 0.5, 0.5] }],
      plate: [{ g: 'cylinder', c: C, t: [0, -0.4, 0], s: [2.6, 0.1, 2.6], r: [0.35, 0, 0] }, { g: 'torus', c: lighten(C, 0.5), t: [0, -0.33, 0], s: [2.5, 0.5, 2.5], r: [0.35, 0, 0] }, { g: 'sphere', c: A, t: [-0.4, -0.05, 0.1], s: [0.7, 0.55, 0.7], bob: 0.03 }, { g: 'sphere', c: hex('#6DAF5A'), t: [0.45, -0.1, 0.2], s: [0.55, 0.4, 0.55] }, { g: 'sphere', c: A2, t: [0.1, -0.1, -0.45], s: [0.5, 0.35, 0.5] }, { g: 'cylinder', c: B, t: [1.9, 0.4, -0.3], s: [0.55, 0.9, 0.55], bob: 0.05 }],
      clock: [{ g: 'torus', c: A, s: [2.6, 2.6, 2.6], r: [Math.PI / 2, 0, 0], rotz: 0 }, { g: 'cylinder', c: C, s: [2.2, 0.1, 2.2], r: [Math.PI / 2, 0, 0] }, { g: 'box', c: B, t: [0, 0.35, 0.12], s: [0.08, 0.8, 0.05], hand: 0.5 }, { g: 'box', c: A, t: [0, 0.25, 0.15], s: [0.08, 0.55, 0.05], hand: 0.08 }].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { var a = (i / 12) * Math.PI * 2; return { g: 'sphere', c: i % 3 ? A2 : A, t: [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.1], s: [0.09, 0.09, 0.09] }; })),
      books: [0, 1, 2, 3].map(function (i) { return { g: 'box', c: [A, C, A2, B][i], t: [0, -0.8 + i * 0.32, 0], s: [1.6 - (i % 2) * 0.2, 0.28, 1.1], r: [0, (i - 1.5) * 0.15, 0], spin: 0.2 }; }).concat([{ g: 'box', c: A, t: [0.2, 0.75, 0], s: [0.9, 0.06, 0.9], r: [0, 0.6, 0], spin: 0.4, bob: 0.08 }, { g: 'sphere', c: C, t: [-1.3, 0.8, 0.4], s: [0.35, 0.35, 0.35], bob: 0.12 }]),
      grid: [-1, 0, 1].reduce(function (acc, x) { return acc.concat([-1, 0, 1].map(function (y) { return { g: (x + y) % 2 ? 'sphere' : 'box', c: (x + y + 2) % 3 === 0 ? A : (x + y + 2) % 3 === 1 ? C : A2, t: [x * 0.95, y * 0.85, (x * y) * 0.2], s: [0.55, 0.55, 0.55], r: [0.4, 0.6, 0], spin: 0.4 + (x + 1) * 0.1, bob: 0.05 }; })); }, []),
      crystal: [{ g: 'torus', c: A, s: [2.4, 2.4, 2.4], r: [0.4, 0, 0], spin: 0.25 }, { g: 'torus', c: A2, s: [2.0, 2.0, 2.0], r: [1.9, 0.6, 0], spin: -0.3 }, { g: 'box', c: B, s: [0.9, 0.9, 0.9], r: [0.7, 0.7, 0.2], spin: 0.6, bob: 0.06 }, { g: 'box', c: C, s: [0.55, 0.55, 0.55], r: [0.2, 0.2, 0.9], spin: -0.9 }]
    };
    return S[name] || S.hub;
  }

  var VS = 'attribute vec3 p;attribute vec3 n;uniform mat4 M;uniform mat4 VP;uniform mat3 N;varying vec3 vN;varying vec3 vW;void main(){vec4 w=M*vec4(p,1.0);vW=w.xyz;vN=normalize(N*n);gl_Position=VP*w;}';
  var FS = 'precision mediump float;uniform vec3 C;uniform vec3 E;varying vec3 vN;varying vec3 vW;void main(){vec3 n=normalize(vN);vec3 l1=normalize(vec3(0.6,0.9,0.7));vec3 l2=normalize(vec3(-0.8,0.2,-0.4));vec3 v=normalize(E-vW);float d=max(dot(n,l1),0.0)*0.85+max(dot(n,l2),0.0)*0.25;float s=pow(max(dot(n,normalize(l1+v)),0.0),48.0)*0.55;float rim=pow(1.0-max(dot(n,v),0.0),3.0)*0.35;vec3 col=C*(0.28+d)+vec3(s)+C*rim;gl_FragColor=vec4(col,1.0);}';

  /**
   * mount(container, sceneName, palette) → { dispose } ou null (sem WebGL).
   * O canvas é decorativo (aria-hidden); o texto alternativo fica no chamador.
   */
  function mount(container, sceneName, palette, opts) {
    opts = opts || {};
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'cx-gl';
    var gl;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl || opts.forceFallback) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    var loc = { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n'), M: gl.getUniformLocation(prog, 'M'), VP: gl.getUniformLocation(prog, 'VP'), N: gl.getUniformLocation(prog, 'N'), C: gl.getUniformLocation(prog, 'C'), E: gl.getUniformLocation(prog, 'E') };
    var GEO = { box: box(), sphere: sphere(22), torus: torus(), cylinder: cylinder(32) };
    var buffers = [];
    var meshes = {};
    Object.keys(GEO).forEach(function (k) {
      var pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(GEO[k].p), gl.STATIC_DRAW);
      var nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(GEO[k].n), gl.STATIC_DRAW);
      buffers.push(pb, nb);
      meshes[k] = { pb: pb, nb: nb, count: GEO[k].p.length / 3 };
    });
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.disable(gl.CULL_FACE); // malhas simples sem garantia de ordem dos vértices
    var nodes = scene(sceneName, palette);
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var raf = 0, visible = true, t0 = performance.now(), px = 0, py = 0, tx = 0, ty = 0, alive = true;
    container.appendChild(canvas);

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      var w = Math.max(1, Math.round(container.clientWidth * dpr)), h = Math.max(1, Math.round(container.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    function draw(now) {
      if (!alive) return;
      size();
      var t = (now - t0) / 1000;
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var asp = canvas.width / canvas.height;
      var dist = asp < 0.9 ? 7.4 : 5.6;
      var eye = [0, 0.6, dist];
      var view = mul(trans(0, -0.2, -dist), mul(rotX(0.12 + py * 0.25), rotY(px * 0.45 + (reduce ? 0.4 : Math.sin(t * 0.25) * 0.2))));
      var VP = mul(persp(0.62, asp, 0.1, 50), view);
      gl.uniformMatrix4fv(loc.VP, false, new Float32Array(VP));
      gl.uniform3fv(loc.E, new Float32Array(eye));
      nodes.forEach(function (nd, idx) {
        var m = meshes[nd.g];
        var r = nd.r || [0, 0, 0], s = nd.s || [1, 1, 1], tr = nd.t || [0, 0, 0];
        var spin = reduce ? 0 : (nd.spin || 0) * t;
        var bob = reduce ? 0 : Math.sin(t * 1.6 + idx) * (nd.bob || 0);
        var hand = nd.hand ? (reduce ? -0.6 : -t * nd.hand) : 0;
        var M = mul(trans(tr[0], tr[1] + bob, tr[2]), mul(rotY(spin), mul(rotZ(hand), mul(rotZ(r[2]), mul(rotY(r[1]), mul(rotX(r[0]), scale(s[0], s[1], s[2])))))));
        if (nd.group) M = mul(rotY(reduce ? 0.5 : t * 0.3), mul(rotY(-spin), M));
        if (nd.sq) M = mul(M, scale(nd.sq[0], nd.sq[1], nd.sq[2]));
        gl.uniformMatrix4fv(loc.M, false, new Float32Array(M));
        gl.uniformMatrix3fv(loc.N, false, new Float32Array(normalMat(M)));
        gl.uniform3fv(loc.C, new Float32Array(nd.c));
        gl.bindBuffer(gl.ARRAY_BUFFER, m.pb); gl.enableVertexAttribArray(loc.p); gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.enableVertexAttribArray(loc.n); gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, m.count);
      });
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(draw);
      else raf = 0;
    }
    function wake() { if (!raf && alive && visible && !document.hidden) raf = requestAnimationFrame(draw); }
    function onMove(e) {
      var r = container.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (reduce) { requestAnimationFrame(draw); }
    }
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) wake(); }, { threshold: 0.01 }) : null;
    if (io) io.observe(container);
    var ro = 'ResizeObserver' in window ? new ResizeObserver(function () { if (reduce || !raf) requestAnimationFrame(draw); }) : null;
    if (ro) ro.observe(container);
    container.addEventListener('pointermove', onMove);
    document.addEventListener('visibilitychange', wake);
    raf = requestAnimationFrame(draw);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); alive = false; if (opts.onLost) opts.onLost(); });

    return {
      dispose: function () {
        alive = false;
        if (raf) cancelAnimationFrame(raf);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        container.removeEventListener('pointermove', onMove);
        document.removeEventListener('visibilitychange', wake);
        buffers.forEach(function (b) { gl.deleteBuffer(b); });
        gl.deleteProgram(prog); gl.deleteShader(vs); gl.deleteShader(fs);
        var ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
        canvas.remove();
      }
    };
  }

  window.CXGL = { mount: mount };
})();
