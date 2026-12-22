/* Login hourglass: a visible sand stream with falling grains and splash, plus brighter comets along the orbit ring.
   Drawn as an SVG over the video, in the same 390x759 coordinates as the artwork frame. */
(function () {
  const frame = document.querySelector('#login .login-art-frame');
  if (!frame) return;
  const NS = 'http://www.w3.org/2000/svg';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.append(n);
    return n;
  };
  const anim = (parent, attributeName, values, dur, extra) =>
    still ? null : el('animate', Object.assign({ attributeName, values, dur: dur + 's', repeatCount: 'indefinite' }, extra), parent);
  // Fixed pseudo-random sequence, so the grains look natural but identical on every load.
  let seed = 7;
  const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

  const svg = el('svg', { class: 'login-hourglass-fx', viewBox: '0 0 390 759', 'aria-hidden': 'true' });
  svg.innerHTML =
    '<defs>' +
    '<radialGradient id="hgGlow"><stop offset="0" stop-color="#fff6cc" stop-opacity=".95"/><stop offset=".4" stop-color="#ffc83d" stop-opacity=".55"/><stop offset="1" stop-color="#ffb000" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="hgStream" gradientUnits="userSpaceOnUse" x1="0" y1="253" x2="0" y2="308"><stop offset="0" stop-color="#fff3c0"/><stop offset=".6" stop-color="#ffd35a"/><stop offset="1" stop-color="#ffb81f"/></linearGradient>' +
    '<filter id="hgBlur" filterUnits="userSpaceOnUse" x="150" y="120" width="260" height="260"><feGaussianBlur stdDeviation="2.6"/></filter>' +
    '<filter id="hgSoft" filterUnits="userSpaceOnUse" x="150" y="120" width="260" height="260"><feGaussianBlur stdDeviation="12"/></filter>' +
    '<mask id="hgBehind" maskUnits="userSpaceOnUse" x="150" y="120" width="260" height="260"><rect x="150" y="120" width="260" height="260" fill="#fff"/>' +
    '<ellipse cx="277" cy="243" rx="38" ry="30" fill="#000" filter="url(#hgSoft)"/></mask>' +
    '</defs>';

  /* ---- Orbit ring ---- */
  const RING = 'M322.6 214.8C343 219.6 357.8 228.5 357.8 240.4C357.8 255.6 335.6 270.4 313.3 281.5C304.1 286.3 300.4 297.4 291.1 303.3' +
               'C274.4 314.1 255.9 319.6 235.6 322.2C213.3 324.8 191.9 320.4 191.9 305.6C191.9 290.7 228.1 270.4 259.6 263C285.6 257 298.5 214.8 322.6 214.8Z';
  const orbit = el('g', { mask: 'url(#hgBehind)', fill: 'none', 'stroke-linecap': 'round' }, svg);
  el('path', { d: RING, stroke: '#ffcf5c', 'stroke-width': '.8', opacity: '.38' }, orbit);
  const DUR = 3.6;
  [0, .5].forEach(offset => {
    // Each comet is a long faint tail, a shorter bright body and a white head, all ending at the same point.
    [[26, 1.2, '#ffbe2e', .45, false], [13, 2.2, '#ffd563', .9, false], [13, 6, '#ffb61a', .75, true], [4, 1.8, '#fffbe8', 1, false]].forEach(([len, w, color, op, blur]) => {
      const p = el('path', { d: RING, pathLength: '100', stroke: color, 'stroke-width': w, opacity: op, 'stroke-dasharray': len + ' ' + (100 - len), 'stroke-dashoffset': len }, orbit);
      if (blur) p.setAttribute('filter', 'url(#hgBlur)');
      anim(p, 'stroke-dashoffset', len + ';' + (len - 100), DUR, { begin: (-offset * DUR) + 's' });
    });
    if (!still) {
      const spark = el('circle', { r: '5', fill: 'url(#hgGlow)' }, orbit);
      el('animateMotion', { path: RING, dur: DUR + 's', begin: (-offset * DUR) + 's', repeatCount: 'indefinite', calcMode: 'linear' }, spark);
    }
  });

  /* ---- Sand ---- */
  const sand = el('g', {}, svg);
  const STREAM = 'M278.6 253.5C279 268 279.6 290 280 307';
  el('path', { d: STREAM, fill: 'none', stroke: '#ffb71c', 'stroke-width': '6', opacity: '.65', filter: 'url(#hgBlur)' }, sand);
  el('path', { d: STREAM, fill: 'none', stroke: 'url(#hgStream)', 'stroke-width': '2.4', 'stroke-linecap': 'round' }, sand);
  // Bright clumps sliding down the stream give it visible speed.
  [['3 7', 1.6, '#fffdf0', .38], ['1.5 5.5', 3.2, '#ffe48a', .27]].forEach(([dash, w, color, d]) => {
    const p = el('path', { d: STREAM, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-dasharray': dash, 'stroke-linecap': 'round', opacity: '.9' }, sand);
    const period = dash.split(' ').reduce((s, n) => s + Number(n), 0);
    anim(p, 'stroke-dashoffset', '0;' + (-period * 2), d);
  });

  if (!still) {
    // Loose grains around the stream, accelerating as they fall.
    for (let i = 0; i < 30; i++) {
      const x = 279 + rnd(-1.2, 1.4), drift = rnd(-3.4, 3.4), d = rnd(.48, .8).toFixed(2), begin = -rnd(0, 1) + 's';
      const g = el('circle', { r: rnd(.45, 1.15).toFixed(2), fill: rnd(0, 1) > .55 ? '#fff3b8' : '#ffc93a' }, sand);
      anim(g, 'cy', '255;307', d, { begin, calcMode: 'spline', keyTimes: '0;1', keySplines: '.5 0 .9 .6' });
      anim(g, 'cx', x.toFixed(1) + ';' + (x + drift).toFixed(1), d, { begin });
      anim(g, 'opacity', '0;1;1;.2', d, { begin, keyTimes: '0;.15;.85;1' });
    }
    // Grains that bounce off the top of the pile and roll down its sides.
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, reach = rnd(4, 24), lift = rnd(3, 13), drop = reach * rnd(.35, .55);
      const d = rnd(.55, 1.05).toFixed(2), begin = -rnd(0, 1.2) + 's';
      const g = el('circle', { r: rnd(.45, 1.1).toFixed(2), fill: rnd(0, 1) > .5 ? '#fff0ad' : '#ffbf2e' }, sand);
      el('animateMotion', { path: 'M280 307q' + (side * reach * .45).toFixed(1) + ' ' + (-lift).toFixed(1) + ' ' + (side * reach).toFixed(1) + ' ' + drop.toFixed(1), dur: d + 's', begin, repeatCount: 'indefinite' }, g);
      anim(g, 'opacity', '1;.9;0', d, { begin, keyTimes: '0;.65;1' });
    }
  }

  const impact = el('ellipse', { cx: '280', cy: '307.5', rx: '11', ry: '5', fill: 'url(#hgGlow)' }, sand);
  anim(impact, 'rx', '9;14;10;13;9', .9);
  anim(impact, 'opacity', '.75;1;.8;.95;.75', .9);
  const neck = el('circle', { cx: '278.6', cy: '254', r: '4.5', fill: 'url(#hgGlow)' }, sand);
  anim(neck, 'opacity', '.6;1;.6', 1.1);

  frame.append(svg);
})();
