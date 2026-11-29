/* Week 9 slide widgets: the velocity update of one particle, a particle swarm on the mountain.
   Loaded after slides.js by week9-slides.html. */
(() => {
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const stopKeys = e => e.addEventListener('keydown', ev => ev.stopPropagation());
  const fmt = (x, d = 1) => Number(x).toFixed(d);
  const el = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function prng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // arrow from (x1, y1) to (x2, y2), in screen units
  function arrow(x1, y1, x2, y2, colour, width = 2.6, dash) {
    const g = el('g', {});
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) return g;
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = Math.min(12, L * 0.4);
    g.appendChild(el('path', { d: `M${fmt(x1)} ${fmt(y1)} L${fmt(x2 - ux * h * 0.7)} ${fmt(y2 - uy * h * 0.7)}`, stroke: colour, 'stroke-width': width, fill: 'none', 'stroke-dasharray': dash || 'none' }));
    g.appendChild(el('path', { d: `M${fmt(x2)} ${fmt(y2)} L${fmt(x2 - ux * h - uy * h * 0.45)} ${fmt(y2 - uy * h + ux * h * 0.45)} L${fmt(x2 - ux * h + uy * h * 0.45)} ${fmt(y2 - uy * h - ux * h * 0.45)} Z`, fill: colour }));
    return g;
  }

  /* ================= 1.3 the velocity update of one particle, built up step by step =================
     step 0: the particle, p, g and its previous move
     step 1: + inertia w v           (drawn from the particle)
     step 2: + cognitive c1 r1 (p - x) (drawn from the particle)
     step 3: + social c2 r2 (g - x)    (drawn from the particle)
     step 4: the three vectors slide into a head-to-tail chain
     step 5: the resultant v(t+1) and the new position x(t+1) */
  (() => {
    const svg = $('vu-svg');
    if (!svg) return;
    const wIn = $('vu-w'), c1In = $('vu-c1'), c2In = $('vu-c2'), nextBtn = $('vu-next');
    [wIn, c1In, c2In].forEach(stopKeys);
    const S = 52, OX = 40, OY = 380;
    const X = x => OX + x * S, Y = y => OY - y * S;
    const P0 = [3.0, 2.0], V0 = [1.6, 1.4], PB = [2.2, 4.9], GB = [8.6, 4.2];
    const LABELS = ['add inertia', 'add cognitive', 'add social', 'arrange head to tail', 'show the sum', 'start again'];
    const C_IN = '#5E6472', C_CO = '#1D5FA3', C_SO = '#1F7A4D', C_TOT = '#B3261E';
    let rng = prng(7), r1 = [0.62, 0.55], r2 = [0.48, 0.41];
    let step = 0, frac = 1, raf = null;
    const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const ease = f => f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
    function starPath(cx, cy, r) {
      let d = '';
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + fmt(cx + rr * Math.cos(a)) + ' ' + fmt(cy + rr * Math.sin(a)); }
      return d + 'Z';
    }
    function terms() {
      const w = +wIn.value, c1 = +c1In.value, c2 = +c2In.value;
      const inert = V0.map(v => w * v);
      const cog = [0, 1].map(k => c1 * r1[k] * (PB[k] - P0[k]));
      const soc = [0, 1].map(k => c2 * r2[k] * (GB[k] - P0[k]));
      const vn = [0, 1].map(k => inert[k] + cog[k] + soc[k]);
      return { w, c1, c2, inert, cog, soc, vn, xn: [0, 1].map(k => P0[k] + vn[k]) };
    }
    // a vector d (world units) drawn from point a, scaled by s, with a label offset to its left
    function vec(kids, a, d, s, colour, label, width) {
      const b = [a[0] + d[0] * s, a[1] + d[1] * s];
      kids.push(arrow(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), colour, width));
      if (s > 0.6) {
        const L = Math.hypot(d[0], d[1]) || 1, nx = -d[1] / L, ny = d[0] / L;
        // screen normal is (nx, -ny); put the label on that side, anchored so it never crosses the arrow
        const mx = X((a[0] + b[0]) / 2) + nx * 10, my = Y((a[1] + b[1]) / 2) - ny * 12;
        const anchor = nx < -0.3 ? 'end' : (nx > 0.3 ? 'start' : 'middle');
        kids.push(el('text', { x: fmt(mx), y: fmt(my + 5), 'font-size': 14, fill: colour, 'font-weight': 700, 'text-anchor': anchor, class: 'halo' }, label));
      }
    }
    function draw() {
      const t = terms(), f = ease(frac);
      $('vu-wv').textContent = t.w.toFixed(2); $('vu-c1v').textContent = t.c1.toFixed(1); $('vu-c2v').textContent = t.c2.toFixed(1);
      const kids = [];
      for (let k = 0; k <= 12; k++) kids.push(el('path', { class: 'grid', d: `M${X(k)} ${Y(0)} V ${Y(6.6)}` }));
      for (let k = 0; k <= 6; k++) kids.push(el('path', { class: 'grid', d: `M${X(0)} ${Y(k)} H ${X(12)}` }));
      kids.push(el('circle', { cx: X(PB[0]), cy: Y(PB[1]), r: 9, fill: '#fff', stroke: C_CO, 'stroke-width': 3 }));
      kids.push(el('text', { x: X(PB[0]) + 14, y: Y(PB[1]) - 8, 'font-size': 15, fill: C_CO, 'font-weight': 700 }, 'p (personal best)'));
      kids.push(el('path', { d: starPath(X(GB[0]), Y(GB[1]), 14), fill: '#F2B705', stroke: 'var(--ink)', 'stroke-width': 1 }));
      kids.push(el('text', { x: X(GB[0]) - 10, y: Y(GB[1]) - 20, 'font-size': 15, fill: '#A85A00', 'font-weight': 700, 'text-anchor': 'middle' }, 'g (global best)'));
      kids.push(arrow(X(P0[0] - V0[0]), Y(P0[1] - V0[1]), X(P0[0]), Y(P0[1]), '#9aa0aa', 2, '6 4'));
      kids.push(el('text', { x: X(P0[0] - V0[0]) - 6, y: Y(P0[1] - V0[1]) + 18, 'font-size': 13, class: 'muted' }, 'previous move v(t)'));
      // where each term starts: at the particle until step 4, then sliding into the chain
      const move = step === 4 ? f : (step > 4 ? 1 : 0);
      const tip1 = [P0[0] + t.inert[0], P0[1] + t.inert[1]];
      const tip2 = [tip1[0] + t.cog[0], tip1[1] + t.cog[1]];
      const sCo = lerp(P0, tip1, move), sSo = lerp(P0, tip2, move);
      if (step >= 4 && move < 1) {   // faint copies where the vectors were, while they slide
        kids.push(arrow(X(P0[0]), Y(P0[1]), X(P0[0] + t.cog[0]), Y(P0[1] + t.cog[1]), C_CO, 1.4, '4 4'));
        kids.push(arrow(X(P0[0]), Y(P0[1]), X(P0[0] + t.soc[0]), Y(P0[1] + t.soc[1]), C_SO, 1.4, '4 4'));
      }
      if (step >= 1) vec(kids, P0, t.inert, step === 1 ? f : 1, C_IN, 'w v', 3.2);
      if (step >= 2) vec(kids, sCo, t.cog, step === 2 ? f : 1, C_CO, 'c₁r₁(p − x)', 3.2);
      if (step >= 3) vec(kids, sSo, t.soc, step === 3 ? f : 1, C_SO, 'c₂r₂(g − x)', 3.2);
      if (step >= 5) {
        const s = f;
        kids.push(arrow(X(P0[0]), Y(P0[1]), X(P0[0] + t.vn[0] * s), Y(P0[1] + t.vn[1] * s), C_TOT, 4.2));
        if (s > 0.98) {
          kids.push(el('circle', { cx: fmt(X(t.xn[0])), cy: fmt(Y(t.xn[1])), r: 8, fill: C_TOT, stroke: '#fff', 'stroke-width': 2 }));
          kids.push(el('text', { x: fmt(X(t.xn[0]) + 12), y: fmt(Y(t.xn[1]) + 5), 'font-size': 15, fill: C_TOT, 'font-weight': 700 }, 'x(t+1)'));
          const mx = X(P0[0] + t.vn[0] * 0.55) + 16, my = Y(P0[1] + t.vn[1] * 0.55) + 10;
          kids.push(el('text', { x: fmt(mx), y: fmt(my), 'font-size': 15, fill: C_TOT, 'font-weight': 700, class: 'halo' }, 'v(t+1)'));
          if (t.xn[0] < 0 || t.xn[0] > 12.4 || t.xn[1] < 0 || t.xn[1] > 7.1) kids.push(el('text', { x: 660, y: 24, 'font-size': 14, 'text-anchor': 'end', fill: C_TOT, 'font-weight': 700 }, 'x(t+1) is off the picture: a big overshoot'));
        }
      }
      kids.push(el('circle', { cx: X(P0[0]), cy: Y(P0[1]), r: 8, fill: 'var(--ink)' }));
      kids.push(el('text', { x: X(P0[0]) - 12, y: Y(P0[1]) + 26, 'font-size': 15, 'font-weight': 700 }, 'x(t)'));
      svg.replaceChildren(...kids);
      const f2 = v => `(${v[0].toFixed(2)}, ${v[1].toFixed(2)})`;
      const rows = [`r₁ = ${f2(r1)}, r₂ = ${f2(r2)}`];
      if (step >= 1) rows.push(`<span style="color:${C_IN}">inertia</span> w v = ${f2(t.inert)}`);
      if (step >= 2) rows.push(`<span style="color:${C_CO}">cognitive</span> = ${f2(t.cog)}`);
      if (step >= 3) rows.push(`<span style="color:${C_SO}">social</span> = ${f2(t.soc)}`);
      if (step >= 5) rows.push(`<b style="color:${C_TOT}">v(t+1) = ${f2(t.vn)}</b>`, `x(t+1) = x(t) + v(t+1) = ${f2(t.xn)}`);
      $('vu-out').innerHTML = rows.join('<br>');
      nextBtn.textContent = LABELS[step];
    }
    function animate() {
      if (raf) cancelAnimationFrame(raf);
      const t0 = performance.now(), dur = step === 4 ? 1100 : 650;
      const tick = now => { frac = Math.min(1, (now - t0) / dur); draw(); raf = frac < 1 ? requestAnimationFrame(tick) : null; };
      frac = 0; raf = requestAnimationFrame(tick);
    }
    nextBtn.addEventListener('click', () => {
      if (step === 5) { if (raf) cancelAnimationFrame(raf); raf = null; step = 0; frac = 1; draw(); return; }
      step++; animate();
    });
    [wIn, c1In, c2In].forEach(i => i.addEventListener('input', () => { frac = 1; draw(); }));
    $('vu-rand').addEventListener('click', () => { r1 = [rng(), rng()]; r2 = [rng(), rng()]; frac = 1; draw(); });
    draw();
  })();

  /* ================= 2.1 a particle swarm on the mountain ================= */
  const PEAKS = [[6.5, 6.0, 1100, 1.3], [2.5, 7.5, 850, 0.9], [3.0, 2.5, 750, 1.0], [8.2, 2.0, 650, 0.8]];
  const H = (x, y) => PEAKS.reduce((s, [cx, cy, a, w]) => s + a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * w * w)), 150);
  const TOP = 1250.01;
  (() => {
    const svg = $('sw-svg');
    if (!svg) return;
    const ins = ['sw-w', 'sw-c1', 'sw-c2', 'sw-n'].map($);
    ins.forEach(stopKeys);
    const S = 38, X0 = 30, Y0 = 10;
    const px = x => X0 + x * S, py = y => Y0 + (10 - y) * S;
    const bg = [el('image', { href: 'assets/img/w8-map.png', x: X0, y: Y0, width: 10 * S, height: 10 * S, preserveAspectRatio: 'none' }),
      el('rect', { x: X0, y: Y0, width: 10 * S, height: 10 * S, fill: 'none', stroke: 'var(--grid)' })];
    PEAKS.forEach(([cx, cy]) => bg.push(el('path', { d: `M${fmt(px(cx))} ${fmt(py(cy) - 7)} l6 10 h-12 z`, class: 'fill-ink' })));
    for (let t = 0; t <= 10; t += 2) {
      bg.push(el('text', { x: px(t), y: Y0 + 10 * S + 18, 'font-size': 12, 'text-anchor': 'middle', class: 'muted' }, t));
      bg.push(el('text', { x: X0 - 6, y: py(t) + 4, 'font-size': 12, 'text-anchor': 'end', class: 'muted' }, t));
    }
    const layer = el('g', {});
    svg.replaceChildren(...bg, layer);
    let rng, x, v, p, fp, g, it, timer = null, seed = 4, prev;
    const params = () => ({ w: +ins[0].value, c1: +ins[1].value, c2: +ins[2].value, n: +ins[3].value });
    function labels() {
      const q = params();
      $('sw-wv').textContent = q.w.toFixed(2); $('sw-c1v').textContent = q.c1.toFixed(1); $('sw-c2v').textContent = q.c2.toFixed(1); $('sw-nv').textContent = q.n;
    }
    function reset() {
      stop(); labels();
      rng = prng(seed); const n = params().n;
      x = Array.from({ length: n }, () => [10 * rng(), 10 * rng()]);
      v = Array.from({ length: n }, () => [(rng() - 0.5) * 2, (rng() - 0.5) * 2]);
      p = x.map(a => a.slice()); fp = p.map(a => H(a[0], a[1]));
      const i = fp.indexOf(Math.max(...fp)); g = p[i].slice(); it = 0; prev = null;
      draw();
    }
    function step() {
      const { w, c1, c2 } = params();
      prev = x.map(a => a.slice());
      for (let i = 0; i < x.length; i++) {
        for (let k = 0; k < 2; k++) {
          v[i][k] = w * v[i][k] + c1 * rng() * (p[i][k] - x[i][k]) + c2 * rng() * (g[k] - x[i][k]);
          x[i][k] = Math.min(10, Math.max(0, x[i][k] + v[i][k]));
        }
        const f = H(x[i][0], x[i][1]);
        if (f > fp[i]) { fp[i] = f; p[i] = x[i].slice(); }
      }
      const j = fp.indexOf(Math.max(...fp)); g = p[j].slice(); it++;
      draw();
    }
    function draw() {
      const kids = [];
      x.forEach((a, i) => {
        if (prev) kids.push(arrow(px(prev[i][0]), py(prev[i][1]), px(a[0]), py(a[1]), 'rgba(179,38,30,.55)', 1.5));
        kids.push(el('circle', { cx: fmt(px(p[i][0])), cy: fmt(py(p[i][1])), r: 3, fill: 'none', stroke: '#1D5FA3', 'stroke-width': 1.2 }));
      });
      x.forEach(a => kids.push(el('circle', { cx: fmt(px(a[0])), cy: fmt(py(a[1])), r: 5.5, fill: '#B3261E', stroke: '#fff', 'stroke-width': 1.4 })));
      const r = 13, cx = px(g[0]), cy = py(g[1]);
      let d = '';
      for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + fmt(cx + rr * Math.cos(an)) + ' ' + fmt(cy + rr * Math.sin(an)); }
      kids.push(el('path', { d: d + 'Z', fill: '#F2B705', stroke: 'var(--ink)', 'stroke-width': 1 }));
      layer.replaceChildren(...kids);
      const mx = x.reduce((s, a) => s + a[0], 0) / x.length, my = x.reduce((s, a) => s + a[1], 0) / x.length;
      const spread = Math.sqrt(x.reduce((s, a) => s + (a[0] - mx) ** 2 + (a[1] - my) ** 2, 0) / x.length);
      const hg = H(g[0], g[1]);
      $('sw-out').innerHTML = `iteration <b>${it}</b><br>global best g = (${g[0].toFixed(3)}, ${g[1].toFixed(3)})<br>h(g) = <b>${hg.toFixed(2)} m</b>` +
        (hg > TOP - 0.05 ? ' <span class="good">the summit</span>' : (it > 30 && spread < 0.05 ? ' <span class="bad">converged on a lower peak</span>' : '')) +
        `<br>swarm spread: ${spread.toFixed(3)} km`;
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } $('sw-run').textContent = 'run'; }
    $('sw-step').addEventListener('click', () => { stop(); step(); });
    $('sw-run').addEventListener('click', () => {
      if (timer) { stop(); return; }
      $('sw-run').textContent = 'pause';
      timer = setInterval(() => { step(); if (it >= 60) stop(); }, 220);
    });
    $('sw-reset').addEventListener('click', () => { seed++; reset(); });
    ins.forEach(i => i.addEventListener('input', () => { labels(); if (i.id === 'sw-n') reset(); }));
    reset();
  })();

  /* ================= formulas: KaTeX, on the slides only ================= */
  if (window.renderMathInElement) {
    renderMathInElement(document.querySelector('.reveal .slides'), {
      delimiters: [{ left: '\\(', right: '\\)', display: false }],
      ignoredClasses: ['notes', 'py'], throwOnError: false
    });
  }
})();
