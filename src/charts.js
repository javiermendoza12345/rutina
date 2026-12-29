// Single-series line chart: real time axis, tap or hover to read a point, table as alternative.
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const W = 340, H = 180, L = 40, R = 16, T = 22, B = 26;

  function el(tag, attrs, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function ticks(min, max) {
    const span = max - min || Math.max(1, max * 0.1), raw = span / 3, p = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= raw);
    const from = Math.floor((min - span * 0.05) / step) * step, out = [];
    for (let v = from; out.length < 8; v += step) { out.push(Math.round(v * 1000) / 1000); if (v >= max) break; }
    return out;
  }

  // points: [{ t: ms, v: number, text }], sorted by time.
  function line(points, { label, fmt, date }) {
    const ys = ticks(Math.min(...points.map(p => p.v)), Math.max(...points.map(p => p.v)));
    const t0 = points[0].t, t1 = points[points.length - 1].t, lo = ys[0], hi = ys[ys.length - 1];
    const x = t => t1 === t0 ? (L + W - R) / 2 : L + (t - t0) / (t1 - t0) * (W - L - R);
    const y = v => H - B - (v - lo) / (hi - lo) * (H - T - B);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', tabindex: 0, role: 'img', 'aria-label': `${label}: de ${points[0].text} a ${points[points.length - 1].text}. Usa las flechas para recorrer los puntos.` });
    for (const v of ys) svg.append(el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }), el('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, fmt(v)));
    svg.append(el('text', { x: L, y: H - 6 }, date(t0)));
    if (t1 !== t0) svg.append(el('text', { x: W - R, y: H - 6, 'text-anchor': 'end' }, date(t1)));
    const cross = el('line', { y1: T, y2: H - B, class: 'cross', visibility: 'hidden' });
    svg.append(cross, el('polyline', { points: points.map(p => `${x(p.t)},${y(p.v)}`).join(' '), class: 'line' }));
    const shown = points.length <= 12 ? points : points.slice(-1);
    for (const p of shown) svg.append(el('circle', { cx: x(p.t), cy: y(p.v), r: 4, class: 'mark' }));
    const focus = el('circle', { r: 5.5, class: 'mark', visibility: 'hidden' });
    const tip = el('text', { y: 12, class: 'value' });
    svg.append(focus, tip);

    let at = points.length - 1;
    function show(i, active) {
      at = i;
      const p = points[i], px = x(p.t);
      tip.textContent = `${date(p.t)}: ${p.text}`;
      tip.setAttribute('x', px < W * 0.35 ? L : px > W * 0.65 ? W - R : px);
      tip.setAttribute('text-anchor', px < W * 0.35 ? 'start' : px > W * 0.65 ? 'end' : 'middle');
      for (const e of [cross, focus]) e.setAttribute('visibility', active ? 'visible' : 'hidden');
      cross.setAttribute('x1', px); cross.setAttribute('x2', px);
      focus.setAttribute('cx', px); focus.setAttribute('cy', y(p.v));
    }
    const pick = e => {
      const box = svg.getBoundingClientRect(), px = (e.clientX - box.left) / box.width * W;
      show(points.reduce((b, p, i) => Math.abs(x(p.t) - px) < Math.abs(x(points[b].t) - px) ? i : b, 0), true);
    };
    svg.addEventListener('pointermove', pick);
    svg.addEventListener('pointerdown', pick);
    svg.addEventListener('pointerleave', () => show(points.length - 1, false));
    svg.addEventListener('blur', () => show(points.length - 1, false));
    svg.addEventListener('keydown', e => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); show(Math.max(0, Math.min(points.length - 1, at + d)), true); }
    });
    show(at, false);
    return svg;
  }
  root.Charts = { line };
})(this);
