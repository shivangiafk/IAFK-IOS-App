/* Professional finish: a registration mark in screen headers, as-of dates, a short loading skeleton, a value chart
   with a range switch on the portfolio breakdown, and one consistent set of haptic taps. Sample data throughout. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const inr = (v, d = 0) => (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const dateText = t => new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The last weekday before today, the day the sample prices are "as of".
  const asOf = (() => { const d = new Date(); d.setHours(12, 0, 0, 0); do { d.setDate(d.getDate() - 1); } while (d.getDay() === 0 || d.getDay() === 6); return d; })();

  /* 1. Registration mark */
  const HIDE = ['Disclosures', 'Who we are', 'Commission and plans', 'Risk and returns', 'Scheme documents', 'Charges and rules',
    'KYC, FATCA and nominee', 'Complaints', 'Investor charter', 'Privacy and terms', 'About this app', 'Audit checklist'];
  function addMark(head, gate) {
    if (!head || head.querySelector('.pro-arn')) return;
    const b = el('button', 'pro-arn', 'ARN-266556');
    b.type = 'button';
    b.setAttribute('aria-label', 'AMFI registered distributor, ARN 266556. Open disclosures');
    b.addEventListener('click', e => { e.stopPropagation(); if (window.flows && window.flows.compliance) window.flows.compliance(); });
    head.appendChild(b);
    if (gate) {
      // Hidden on the disclosure screens themselves, and whenever the title would need a second line to make room.
      const fit = () => { const h = gate; b.hidden = HIDE.includes(h.textContent.trim()); if (!b.hidden && h.getBoundingClientRect().height > parseFloat(getComputedStyle(h).lineHeight || 24) * 1.5) b.hidden = true; };
      const sync = () => { b.hidden = HIDE.includes(gate.textContent.trim()); setTimeout(fit, 60); setTimeout(fit, 420); };
      new MutationObserver(sync).observe(gate, { childList: true, characterData: true, subtree: true });
      sync();
    }
  }
  addMark($('#flowPage .flow-header'), $('#flowTitle'));
  addMark($('#profilePage .pr-head'));
  addMark($('#reportsPage .rp-head'));

  /* 2. As-of dates */
  const metrics = $('#schemeDetailsPage .scheme-metrics-card');
  if (metrics) metrics.after(el('p', 'pro-asof', 'NAV and AUM as of ' + dateText(asOf)));

  /* 3. Skeleton while a data screen opens */
  function skeleton(page) {
    if (reduced() || page.querySelector('.pro-skel')) return;
    const s = el('div', 'pro-skel', '<i></i><i></i><i></i><i></i><i></i>');
    s.setAttribute('aria-hidden', 'true');
    page.appendChild(s);
    setTimeout(() => s.classList.add('out'), 420);
    setTimeout(() => s.remove(), 720);
  }

  /* 4. Value over time */
  const RANGES = [['1M', 30], ['6M', 182], ['1Y', 365], ['All', 900]];
  let range = '1Y', card = null, data = null;

  function build(total) {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const N = 900, inv = total * (301802 / 450299), noise = [];
    let n = 0;
    for (let i = 0; i < N; i++) { n = n * 0.94 + (rnd() - 0.5) * 0.012; noise.push(n); }
    const last = noise[N - 1], vals = [], invs = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      invs.push(inv * (0.12 + 0.88 * u));
      vals.push(invs[i] * (1 + 0.492 * Math.pow(u, 1.15)) * (1 + noise[i] - last * u));
    }
    const k = total / vals[N - 1];
    return vals.map((v, i) => ({ t: asOf.getTime() - (N - 1 - i) * 86400000, v: v * k, i: invs[i] }));
  }

  function smooth(p) {
    let d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' +
        (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
    }
    return d;
  }

  const short = v => v >= 1e5 ? '₹' + (v / 1e5).toFixed(1) + 'L' : '₹' + Math.round(v / 1000) + 'k';

  function render() {
    const k = RANGES.find(r => r[0] === range)[1];
    const full = data.slice(-k), step = Math.max(1, Math.ceil(full.length / 64));
    const pts = full.filter((_, i) => i % step === 0 || i === full.length - 1);
    const W = 320, H = 150, L = 46, R = 316, T = 10, B = 126;
    let lo = Infinity, hi = -Infinity;
    pts.forEach(p => { lo = Math.min(lo, p.v, p.i); hi = Math.max(hi, p.v, p.i); });
    const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    const x = i => L + (R - L) * (i / (pts.length - 1)), y = v => B - (B - T) * ((v - lo) / (hi - lo));
    const vp = pts.map((p, i) => [x(i), y(p.v)]), ip = pts.map((p, i) => [x(i), y(p.i)]);
    const line = smooth(vp);
    const grid = [0, 1, 2].map(j => { const v = lo + (hi - lo) * (j / 2), yy = Math.round(y(v)) + .5; return '<line class="pc-grid" x1="' + L + '" x2="' + R + '" y1="' + yy + '" y2="' + yy + '"/><text class="pc-tick" x="0" y="' + (yy + 3) + '">' + short(v) + '</text>'; }).join('');
    const svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Portfolio value over time, sample data">' +
      '<defs><linearGradient id="pcg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8860b"/><stop offset="1" stop-color="#ffd861"/></linearGradient>' +
      '<linearGradient id="pca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8b64a" stop-opacity=".26"/><stop offset="1" stop-color="#e8b64a" stop-opacity="0"/></linearGradient></defs>' +
      grid + '<path d="' + line + 'L' + R + ' ' + B + 'L' + L + ' ' + B + 'Z" fill="url(#pca)"/>' +
      '<path class="pc-inv" d="' + smooth(ip) + '"/><path class="pc-line" d="' + line + '"/>' +
      '<text class="pc-tick" x="' + L + '" y="146">' + dateText(pts[0].t).replace(/ \d{4}$/, '') + '</text>' +
      '<text class="pc-tick" x="' + R + '" y="146" text-anchor="end">' + dateText(pts[pts.length - 1].t).replace(/ \d{4}$/, '') + '</text>' +
      '<line class="pc-cur" id="pcCur" x1="0" x2="0" y1="' + T + '" y2="' + B + '" style="display:none"/><circle class="pc-dot" id="pcDot" r="4.5" cx="0" cy="0" style="display:none"/></svg>';
    card.querySelector('.pc-plot').innerHTML = svg;

    const val = card.querySelector('.pc-val'), delta = card.querySelector('.pc-delta'), date = card.querySelector('.pc-date');
    const show = idx => {
      const p = pts[idx], gain = p.v - p.i, pct = gain / p.i * 100;
      val.textContent = inr(p.v);
      delta.textContent = (gain >= 0 ? '+' : '') + inr(gain) + ' (' + (gain >= 0 ? '+' : '') + pct.toFixed(1) + '%) returns';
      delta.classList.toggle('down', gain < 0);
      date.textContent = idx === pts.length - 1 ? 'As of ' + dateText(p.t) : dateText(p.t);
    };
    show(pts.length - 1);

    const plot = card.querySelector('.pc-plot'), cur = plot.querySelector('#pcCur'), dot = plot.querySelector('#pcDot');
    const at = ev => {
      const r = plot.getBoundingClientRect(), u = ((ev.clientX - r.left) / r.width * W - L) / (R - L);
      const idx = Math.max(0, Math.min(pts.length - 1, Math.round(u * (pts.length - 1))));
      cur.style.display = ''; dot.style.display = '';
      cur.setAttribute('x1', x(idx)); cur.setAttribute('x2', x(idx)); dot.setAttribute('cx', x(idx)); dot.setAttribute('cy', y(pts[idx].v));
      show(idx);
    };
    const end = () => { cur.style.display = 'none'; dot.style.display = 'none'; show(pts.length - 1); };
    plot.onpointerdown = ev => { try { plot.setPointerCapture(ev.pointerId); } catch (_) {} at(ev); };
    plot.onpointermove = ev => { if (ev.buttons || ev.pointerType === 'touch') at(ev); };
    plot.onpointerup = plot.onpointercancel = end;
  }

  function chart() {
    const host = $('#breakdownPage .bd-card');
    if (!host) return;
    const total = parseFloat(($('#bdCenterValue') || {}).textContent ? $('#bdCenterValue').textContent.replace(/[^\d.]/g, '') : '') || 450299;
    data = build(total);
    if (!card) {
      card = el('section', 'pc');
      card.innerHTML = '<div class="pc-top"><h2>Value over time</h2><div class="pc-seg" role="tablist" aria-label="Range"></div></div>' +
        '<div class="pc-fig"><strong class="pc-val"></strong><span class="pc-delta"></span></div><div class="pc-date"></div>' +
        '<div class="pc-plot"></div><div class="pc-legend"><span>Value</span><span>Invested</span></div>' +
        '<p class="pc-note">Sample figures for the demo. Past performance may or may not be sustained in the future.</p>';
      const seg = card.querySelector('.pc-seg');
      RANGES.forEach(([name]) => {
        const b = el('button', null, name); b.type = 'button'; b.setAttribute('role', 'tab');
        b.addEventListener('click', () => { range = name; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b))); render(); });
        seg.appendChild(b);
      });
      host.after(card);
    }
    card.querySelectorAll('.pc-seg button').forEach(b => b.setAttribute('aria-selected', String(b.textContent === range)));
    render();
  }

  /* Screens that open with a skeleton, and the chart on the breakdown */
  ['breakdownPage', 'reportsPage', 'schemeDetailsPage', 'investmentDetailsPage'].forEach(id => {
    const page = document.getElementById(id);
    if (!page) return;
    new MutationObserver(() => {
      if (page.getAttribute('aria-hidden') !== 'false') return;
      skeleton(page);
      if (id === 'breakdownPage') setTimeout(chart, 80);
    }).observe(page, { attributes: true, attributeFilter: ['aria-hidden'] });
  });

  /* 6. Haptics: one soft tick for a selection, a double tick for a switch, a firmer tap to confirm. The settings switch
     still decides whether any of it is felt. */
  const OWN = '.ot, .ot-slide, .login-slide, .login-submit, .logout-slide, .ls-knob, .key-confirm, .keypad, .logout-go, [data-silent]';
  const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {} };
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : null;
    if (!t || t.closest(OWN)) return;
    if (t.closest('[role="switch"]')) return buzz([8, 36, 8]);
    if (t.closest('.flow-button.primary, .cart-summary .flow-button')) return buzz(18);
    if (t.closest('.dashboard-nav button')) return buzz(7);
    if (t.closest('button,[role="button"],a,[role="tab"]')) buzz(5);
  }, true);
})();
