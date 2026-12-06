/* Coursework brief slides: the cross-section explorer (an asymmetric welded I-beam,
   fixed at both ends, live load at its 95 % design value). Loaded after slides.js. */
(() => {
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const L = 12, RHO = 7850, G = 9.81, E = 200e9;
  const WL = 41202 + 1.645 * 5248;                       // N/m, 95 % design live load
  const LIM = { sig: 165, tau: 100, d: 33.3 };

  function beam(bt, bb, h, t) {                          // all in m
    const A = bt * t + bb * t + (h - 2 * t) * t;
    const wD = A * RHO * G;
    const yb = (bb * t / 2 + h * (h - 2 * t) / 2 + bt * (h - t / 2)) / (bb + h - 2 * t + bt);
    const dt = h - t / 2 - yb, dw = h / 2 - yb, db = yb - t / 2;
    const I = bt * t ** 3 / 12 + bt * t * dt ** 2 + t * (h - 2 * t) ** 3 / 12 + t * (h - 2 * t) * dw ** 2
            + bb * t ** 3 / 12 + bb * t * db ** 2;
    const w = WL + wD, M = w * L * L / 12, V = w * L / 2, c = Math.max(yb, h - yb);
    return { A, m: RHO * A * L, wD, yb, I, c,
             sig: M * c / I / 1e6, tau: V / (t * (h - 2 * t)) / 1e6, d: w * L ** 4 / (384 * E * I) * 1e3 };
  }

  (() => {
    const svg = $('bx-svg');
    if (!svg) return;
    const ins = ['bt', 'bb', 'h', 't'].map(k => $('bx-' + k));
    ins.forEach(i => i.addEventListener('keydown', ev => ev.stopPropagation()));
    function draw() {
      const [bt, bb, h, t] = ins.map(i => +i.value);            // mm
      ['bt', 'bb', 'h', 't'].forEach((k, j) => { $('bx-' + k + 'v').textContent = ins[j].value + ' mm'; });
      const r = beam(bt / 1000, bb / 1000, h / 1000, t / 1000);
      // drawing, to scale: the largest possible section (500 wide, 1200 high) fits the box
      const S = Math.min(380 / 500, 410 / 1200), cx = 210, base = 450;
      const X = mm => cx + mm * S, Y = mm => base - mm * S;
      const kids = [];
      const plate = (x0, y0, w, hh) => kids.push(el('rect', { x: X(x0).toFixed(1), y: Y(y0 + hh).toFixed(1), width: Math.max(1, w * S).toFixed(1), height: Math.max(1, hh * S).toFixed(1), fill: '#cfe0f1', stroke: 'var(--ink)', 'stroke-width': 1.2 }));
      plate(-bb / 2, 0, bb, t); plate(-t / 2, t, t, h - 2 * t); plate(-bt / 2, h - t, bt, t);
      const yna = Y(r.yb * 1000);
      kids.push(el('path', { d: `M20 ${yna.toFixed(1)} H400`, stroke: '#68246D', 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }));
      kids.push(el('text', { x: 400, y: (yna - 6).toFixed(1), 'text-anchor': 'end', 'font-size': 13, fill: '#68246D' }, `neutral axis, ȳ = ${(r.yb * 1000).toFixed(0)} mm`));
      kids.push(el('text', { x: 20, y: 24, 'font-size': 13, class: 'muted' }, 'drawn to scale'));
      svg.replaceChildren(...kids);
      const fmt = (x, d) => x.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
      const check = (name, val, lim, unit, d) => {
        const u = val / lim, ok = u <= 1;
        return `<tr class="chk"><td>${name}</td><td class="v">${fmt(val, d)} ${unit}</td><td class="v">≤ ${lim} ${unit}</td>` +
          `<td><span class="bx-bar${ok ? '' : ' over'}"><i style="width:${Math.min(100, u * 100).toFixed(0)}%"></i></span> ` +
          `<span class="${ok ? 'ok' : 'no'}">${(u * 100).toFixed(0)} %</span></td></tr>`;
      };
      const allOk = r.sig <= LIM.sig && r.tau <= LIM.tau && r.d <= LIM.d;
      $('bx-out').innerHTML = '<table>' +
        `<tr><td>area A, mass m</td><td class="v" colspan="3">${fmt(r.A * 1e4, 1)} cm², <b>${fmt(r.m, 0)} kg</b></td></tr>` +
        `<tr><td>dead load w<sub>D</sub></td><td class="v" colspan="3">${fmt(r.wD, 0)} N/m (live ${fmt(WL, 0)} N/m)</td></tr>` +
        `<tr><td>I; extreme fibre c</td><td class="v" colspan="3">${(r.I * 1e3).toFixed(3)} × 10⁻³ m⁴; ${fmt(r.c * 1000, 0)} mm</td></tr>` +
        check('bending σ<sub>max</sub>', r.sig, LIM.sig, 'MPa', 1) +
        check('shear τ<sub>max</sub>', r.tau, LIM.tau, 'MPa', 1) +
        check('deflection δ<sub>max</sub>', r.d, LIM.d, 'mm', 2) +
        `<tr><td colspan="4" class="${allOk ? 'ok' : 'no'}">${allOk ? 'all three requirements met' : 'at least one requirement violated'}</td></tr></table>`;
    }
    ins.forEach(i => i.addEventListener('input', draw));
    draw();
  })();

  /* formulas: KaTeX, on the slides only */
  if (window.renderMathInElement) {
    renderMathInElement(document.querySelector('.reveal .slides'), {
      delimiters: [{ left: '\\(', right: '\\)', display: false }],
      ignoredClasses: ['notes', 'py'], throwOnError: false
    });
  }
})();
