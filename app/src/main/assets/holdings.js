/* Portfolio holdings. Axis Large Cap is the long-standing holding; four more sample holdings sit beside it
   (silver, gold, small cap and flexi cap). All figures are made-up demo values, not market data.
   This file keeps three things in step: the rows on the Portfolio tab, the totals above them,
   and the Investment details page, which is filled for whichever holding was opened. */
(function () {
  const inr = (v, d = 0) => '₹' + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const signed = (v, d = 0) => (v < 0 ? '−' : '+') + inr(v, d);
  const pct = (v, d = 2) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(d) + '%';
  const units3 = v => v.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const $ = (s, r = document) => r.querySelector(s);

  const AXIS = { id: 'axis-bluechip', name: 'Axis Large Cap Fund Regular Growth', folio: '91074660874', units: 2427.406, nav: 74.52, avgNav: 47.88,
    invested: 116218, value: 180890, dayGain: 1941.92, xirr: 10.26, years: 6.75, risk: 'Moderate', axis: true, cat: 'Large Cap' };

  // id, units, average cost, years held, XIRR, 1D move, folio. NAV and risk come from the fund's own page.
  const SAMPLES = [
    ['hr-uti-silver', 2840.000, 13.35, 1.8, 29.84, 0.62, '73920184651'],
    ['uti-gold', 620.000, 59.80, 2.9, 12.40, 0.35, '58104629377'],
    ['sbi-smallcap', 410.000, 98.40, 3.4, 21.10, 0.48, '40286195530'],
    ['parag-parikh', 1250.000, 56.20, 4.2, 15.70, 0.81, '66019428845']
  ];
  const num = t => { const n = parseFloat(String(t || '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? n : 0; };
  const dateOf = ms => new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }).replace(/ (\d\d)$/, " '$1");

  const holdings = [AXIS];
  SAMPLES.forEach(([id, units, avgNav, years, xirr, day, folio]) => {
    const fund = (window.allSchemes ? allSchemes() : []).find(f => f.id === id);
    const stats = (typeof SCHEME_STATS !== 'undefined' && SCHEME_STATS[id]) || {};
    if (!fund) return;
    const nav = num(stats.nav);
    stats.units = units3(units);               // so Redeem and Invest more see the same units
    SCHEME_STATS[id] = stats;
    const value = units * nav;
    holdings.push({ id, name: fund.name, cat: fund.type || 'Other', folio, units, nav, avgNav, invested: units * avgNav, value,
      dayGain: value - value / (1 + day / 100), xirr, years, risk: stats.risk || 'Moderate' });
  });
  holdings.sort((a, b) => b.value - a.value);
  window.portfolioHoldings = holdings;
  const byId = id => holdings.find(h => h.id === id) || AXIS;
  let openId = AXIS.id;
  window.heldFundName = () => byId(openId).name;

  // ---------- Portfolio tab ----------
  const card = $('.pf-card');
  const tmpl = $('.pf-fund');
  const total = k => holdings.reduce((s, h) => s + h[k], 0);

  function viewText(h, label) {
    const gain = h.value - h.invested;
    if (/^Total/.test(label)) return [signed(gain), '(' + pct(gain / h.invested * 100) + ')'];
    if (/^1D/.test(label)) return [signed(h.dayGain), '(' + pct(h.dayGain / (h.value - h.dayGain) * 100) + ')'];
    return [inr(h.value), '(' + inr(h.invested) + ')'];
  }

  function paintTotals() {
    const value = total('value'), invested = total('invested'), day = total('dayGain'), gain = value - invested;
    $('.pf-caption').textContent = 'Holdings (' + holdings.length + ')';
    $('.pf-total').textContent = inr(value);
    $('.pf-day b').innerHTML = signed(day) + ' <small>(' + pct(day / (value - day) * 100).replace('+', '') + ')</small>';
    const split = $('.pf-split');
    split.setAttribute('aria-label', 'Invested ' + inr(invested) + ' and total returns ' + inr(gain) + ' make up the current value');
    $('.pf-bar-inv').style.setProperty('--w', (invested / value * 100).toFixed(1));
    $('.pf-bar-gain').style.setProperty('--w', (gain / value * 100).toFixed(1));
    const dd = split.querySelectorAll('.pf-legend dd');
    dd[0].textContent = inr(invested);
    dd[1].innerHTML = signed(gain) + ' <small>(' + pct(gain / invested * 100).replace('+', '') + ')</small>';
    paintMetric();
  }

  function paintMetric() {
    const invested = total('invested'), value = total('value');
    const label = $('#metricSelect').firstChild.textContent;
    const xirr = holdings.reduce((s, h) => s + h.xirr * h.invested, 0) / invested;
    const years = holdings.reduce((s, h) => s + h.years * h.invested, 0) / invested;
    const cagr = (Math.pow(value / invested, 1 / years) - 1) * 100;
    $('#metricValue').textContent = (/^CAGR/.test(label) ? cagr : xirr).toFixed(2) + '%';
  }

  function buildRows() {
    const host = tmpl.parentNode, label = $('#pfViewLabel').textContent;
    host.querySelectorAll('.pf-fund').forEach(n => { if (n !== tmpl) n.remove(); });
    holdings.forEach(h => {
      let row = h.axis ? tmpl : tmpl.cloneNode(true);
      if (!h.axis) {
        row.removeAttribute('id');
        row.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        row.querySelectorAll('.amc-mark').forEach(n => n.remove());
        row.classList.remove('has-amc'); delete row.dataset.amcFor;
        row.classList.add('pf-extra');
        row.querySelector('.pf-fund-name').textContent = h.name;
        row.querySelector('.pf-badge').textContent = h.risk;
        const [m, s] = viewText(h, label);
        row.querySelector('.pf-fund-values strong').textContent = m;
        row.querySelector('.pf-fund-values small').textContent = s;
      }
      row.setAttribute('aria-label', h.name + ' details');
      row.onclick = () => openInvestmentDetails(h.id);
      row.dataset.holding = h.id;
      if (!row.parentNode) host.append(row);
    });
    // keep the rows in value order, after the toolbar
    const toolbar = $('.pf-toolbar');
    let anchor = toolbar;
    holdings.forEach(h => { const row = host.querySelector('[data-holding="' + h.id + '"]'); anchor.after(row); anchor = row; });
  }

  function paintRows() {
    const label = $('#pfViewLabel').textContent;
    document.querySelectorAll('.pf-fund.pf-extra').forEach(row => {
      const h = byId(row.dataset.holding), [m, s] = viewText(h, label);
      row.querySelector('.pf-fund-values strong').textContent = m;
      row.querySelector('.pf-fund-values small').textContent = s;
    });
  }

  // ---------- Investment details ----------
  const ov = $('#investmentOverviewContent'), orders = $('#investmentOrdersContent');
  const slots = () => {
    const rows = [...ov.querySelectorAll('.investment-metric-row')].map(r => [...r.querySelectorAll('.im-pair strong')]);
    return [
      $('#investmentFundName'), ...ov.querySelectorAll('.investment-fund-copy p'), $('.investment-current-card strong', ov),
      ...ov.querySelectorAll('.investment-returns-card strong'), ...rows.flat(),
      $('.investment-orders-folio', orders), $('.investment-transaction-list', orders)
    ];
  };
  let original = null;
  function holdFor(h) {
    const when = Date.now(), year = 365 * 864e5, count = 4;
    const swing = [1.06, 0.97, 1.02, 0.95];
    const amount = h.invested / count;
    const tx = swing.map((k, i) => {
      const nav = h.avgNav * k, t = when - h.years * year * (0.92 - i * 0.2);
      return { t, amount, units: amount / nav, nav };
    });
    return tx.sort((a, b) => b.t - a.t);
  }
  function renderHolding(id) {
    openId = byId(id).id;
    const h = byId(id), s = slots();
    if (!original) original = s.map(n => n.innerHTML);
    if (h.axis) { s.forEach((n, i) => { n.innerHTML = original[i]; }); }
    else {
      const gain = h.value - h.invested, months = Math.round(h.years * 12);
      const set = (i, html) => { s[i].innerHTML = html; };
      set(0, h.name);
      set(1, 'Invested for ' + (months >= 12 ? Math.floor(months / 12) + ' year' + (months >= 24 ? 's' : '') : '') + (months % 12 && months >= 12 ? ' ' : '') + (months % 12 ? months % 12 + ' month' + (months % 12 > 1 ? 's' : '') : ''));
      set(2, 'Folio no. ' + h.folio);
      set(3, inr(h.value));
      set(4, signed(h.dayGain, 2) + ' <small>(' + pct(h.dayGain / (h.value - h.dayGain) * 100).replace('+', '') + ')</small>');
      set(5, signed(gain, 2) + ' <small>(' + pct(gain / h.invested * 100).replace('+', '') + ')</small>');
      set(6, inr(h.invested)); set(7, h.xirr.toFixed(2) + '%');
      set(8, inr(h.value, 2)); set(9, '₹0.00');
      set(10, '₹' + h.nav.toFixed(3)); set(11, '₹' + h.avgNav.toFixed(2));
      set(12, units3(h.units));
      set(13, 'Folio no. ' + h.folio);
      set(14, holdFor(h).map(x => '<article class="investment-transaction invested" role="listitem"><div class="investment-transaction-top"><strong>Invested</strong><b>+' + inr(x.amount, 2) + '</b></div><div class="investment-transaction-bottom"><time datetime="' + new Date(x.t).toISOString().slice(0, 10) + '">' + dateOf(x.t) + '</time><span>' + units3(x.units) + ' units / ₹' + x.nav.toFixed(3) + ' NAV</span></div></article>').join(''));
    }
    // Redeem and Invest more act on the holding that is open
    const more = $('#investmentMoreButton'), redeem = $('#investmentRedeemButton');
    if (more) more.onclick = () => flows.investMore(h.name);
    if (redeem) redeem.onclick = () => flows.redeem(h.name);
  }
  window.renderHolding = renderHolding;

  // ---------- wiring ----------
  function start() {
    buildRows(); paintTotals(); paintRows();
    new MutationObserver(paintRows).observe($('#pfViewLabel'), { childList: true, characterData: true, subtree: true });
    new MutationObserver(() => paintMetric()).observe($('#metricSelect'), { childList: true, characterData: true, subtree: true });
    // flows.js writes Axis-only figures here when the metric is switched; put the combined figure back
    new MutationObserver(() => { const want = (() => { const invested = total('invested'), value = total('value'); const l = $('#metricSelect').firstChild.textContent; const x = holdings.reduce((s, h) => s + h.xirr * h.invested, 0) / invested; const y = holdings.reduce((s, h) => s + h.years * h.invested, 0) / invested; return (/^CAGR/.test(l) ? (Math.pow(value / invested, 1 / y) - 1) * 100 : x).toFixed(2) + '%'; })(); if ($('#metricValue').textContent !== want) $('#metricValue').textContent = want; })
      .observe($('#metricValue'), { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // ---------- Portfolio breakdown ----------
  // light, base: every tone sits in the app's gold, amber and cream range, plus its mint
  const COLORS = { 'Large Cap': ['#fff0b8', '#ffd861'], 'Flexi Cap': ['#9af0cf', '#3ee0a2'], 'Small Cap': ['#f0a45a', '#c9772a'], 'Silver': ['#f4f1e8', '#cfc9b8'], 'Gold': ['#d9a93a', '#8f6c1d'] };
  const FALLBACK = ['#e6d5ff', '#b18cff'];
  const tone = cat => COLORS[cat] || FALLBACK;
  const R = 72, SW = 18, C = 2 * Math.PI * R, GAP = -1;
  let picked = null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function groups() {
    const map = new Map();
    holdings.forEach(h => {
      const g = map.get(h.cat) || { cat: h.cat, value: 0, invested: 0, funds: [] };
      g.value += h.value; g.invested += h.invested; g.funds.push(h.name); map.set(h.cat, g);
    });
    return [...map.values()].sort((a, b) => b.value - a.value);
  }

  function renderBreakdown() {
    const page = document.getElementById('breakdownPage');
    if (!page) return;
    const list = groups(), sum = list.reduce((s, g) => s + g.value, 0);
    let pcts = list.map(g => g.value / sum * 100);
    let start = 0;
    $('#bdDonut').innerHTML = pie3d(list, pcts) +
      '<div class="bd-center"><small id="bdCenterLabel">Total value</small><strong id="bdCenterValue">' + inr(sum) + '</strong><span id="bdCenterSub">' + holdings.length + ' holdings</span></div>';
    $('#bdBar').innerHTML = list.map((g, i) => '<i style="flex:' + pcts[i].toFixed(3) + ';background:linear-gradient(90deg,' + tone(g.cat)[0] + ',' + tone(g.cat)[1] + ')"></i>').join('');
    $('#bdList').innerHTML = list.map((g, i) => {
      const col = tone(g.cat)[1], gain = g.value - g.invested;
      return '<button type="button" class="bd-row" data-cat="' + esc(g.cat) + '" style="--c:' + col + ';--n:' + i + '"><span class="bd-dot"></span><span class="bd-copy"><strong>' + esc(g.cat) + '</strong><small>' + esc(g.funds.join(', ')) + '</small></span><span class="bd-fig"><b>' + inr(g.value) + '</b><em>' + pcts[i].toFixed(1) + '%</em></span><span class="bd-meter"><i style="--w:' + pcts[i].toFixed(1) + '"></i></span></button>';
    }).join('');
    page.querySelectorAll('.bd-row').forEach(row => row.onclick = () => pick(row.dataset.cat === picked ? null : row.dataset.cat));
    page.querySelectorAll('.bd-slice').forEach(c => c.onclick = () => pick(c.dataset.cat === picked ? null : c.dataset.cat));
    picked = null; paintPick();
  }


  // A tilted, extruded pie: every slice is a top face, a curved wall and the cut sides that face the viewer,
  // pulled apart by a different amount and drawn back to front.
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, k) => '#' + hexRgb(h).map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
  const lum = h => { const [r, g, b] = hexRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  function pie3d(list, pcts) {
    const CX = 160, CY = 108, RX = 112, RY = 80, H = 36, W = 320, HT = 292;
    const EX = [4, 20, 12, 26, 16, 22];
    const P = (a, dx, dy, dz) => (CX + dx + RX * Math.cos(a)).toFixed(2) + ' ' + (CY + dy + dz + RY * Math.sin(a)).toFixed(2);
    const span0 = pcts[0] / 100 * 2 * Math.PI;
    let a = Math.PI / 2 - span0 / 2;
    const items = list.map((g, i) => {
      const span = pcts[i] / 100 * 2 * Math.PI, a1 = a, a2 = a + span, mid = a1 + span / 2; a = a2;
      const e = EX[i % EX.length];
      return { g, i, a1, a2, mid, span, dx: Math.cos(mid) * e, dy: Math.sin(mid) * e * 0.8 };
    });
    const norm = x => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    let defs = '<radialGradient id="bdFloor" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#c99a2a" stop-opacity=".42"/><stop offset=".6" stop-color="#c99a2a" stop-opacity=".12"/><stop offset="1" stop-color="#c99a2a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="bdGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>';
    items.forEach(it => {
      const t = tone(it.g.cat);
      defs += '<linearGradient id="bdt' + it.i + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t[0] + '"/><stop offset="1" stop-color="' + t[1] + '"/></linearGradient>' +
        '<linearGradient id="bdw' + it.i + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + mix(t[1], .42) + '"/><stop offset=".45" stop-color="' + mix(t[1], .78) + '"/><stop offset="1" stop-color="' + mix(t[1], .38) + '"/></linearGradient>' +
        '<linearGradient id="bdr' + it.i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix(t[1], .62) + '"/><stop offset="1" stop-color="' + mix(t[1], .3) + '"/></linearGradient>';
    });
    const order = items.slice().sort((x, y) => Math.sin(x.mid) - Math.sin(y.mid));
    const body = order.map(it => {
      const { a1, a2, span, i, g } = it, t = tone(g.cat), large = span > Math.PI ? 1 : 0;
      const top = 'M' + P(0, 0, 0, 0).replace(/^.*$/, CX + ' ' + CY) + ' L' + P(a1, 0, 0, 0) + ' A' + RX + ' ' + RY + ' 0 ' + large + ' 1 ' + P(a2, 0, 0, 0) + ' Z';
      // wall: the stretch of the rim that faces the viewer (angles 0..PI)
      let wall = '';
      [[0, Math.PI], [2 * Math.PI, 3 * Math.PI]].forEach(([lo, hi]) => {
        let s = norm(a1), e = s + span; const off = a1 - s; // work in [s, e] on 0..4PI
        const from = Math.max(s, lo), to = Math.min(e, hi);
        if (to > from + 1e-4) wall += 'M' + P(from + off, 0, 0, 0) + ' A' + RX + ' ' + RY + ' 0 0 1 ' + P(to + off, 0, 0, 0) + ' L' + P(to + off, 0, 0, H) + ' A' + RX + ' ' + RY + ' 0 0 0 ' + P(from + off, 0, 0, H) + ' Z';
      });
      let cuts = '';
      if (Math.cos(a1) < 0) cuts += '<path d="M' + CX + ' ' + CY + ' L' + P(a1, 0, 0, 0) + ' L' + P(a1, 0, 0, H) + ' L' + CX + ' ' + (CY + H) + ' Z" fill="url(#bdr' + i + ')"/>';
      if (Math.cos(a2) > 0) cuts += '<path d="M' + CX + ' ' + CY + ' L' + P(a2, 0, 0, 0) + ' L' + P(a2, 0, 0, H) + ' L' + CX + ' ' + (CY + H) + ' Z" fill="url(#bdr' + i + ')"/>';
      const pc = pcts[i], label = (pc >= 10 ? pc.toFixed(0) : pc.toFixed(1)) + '%';
      const k = span > 1 ? 0.56 : 0.66;
      const lx = CX + Math.cos(it.mid) * RX * k, ly = CY + Math.sin(it.mid) * RY * k + 5;
      const dark = lum(t[0]) > 0.5;
      const e = EX[i % EX.length];
      return '<g class="bd-slice" data-cat="' + esc(g.cat) + '" style="--dx:' + it.dx.toFixed(1) + 'px;--dy:' + it.dy.toFixed(1) + 'px;--px:' + (Math.cos(it.mid) * 10).toFixed(1) + 'px;--py:' + (Math.sin(it.mid) * 7 - 8).toFixed(1) + 'px;--n:' + i + '">' +
        '<g class="bd-in">' + (wall ? '<path d="' + wall + '" fill="url(#bdw' + i + ')" stroke="' + mix(t[1], .3) + '" stroke-width=".6" stroke-linejoin="round"/>' : '') + cuts +
        '<path d="' + top + '" fill="url(#bdt' + i + ')" stroke="' + t[0] + '" stroke-opacity=".9" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="' + top + '" fill="url(#bdGloss)" stroke="#fff" stroke-opacity=".22" stroke-width=".7" stroke-linejoin="round"/>' +
        '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" class="bd-pct' + (dark ? ' dk' : '') + '">' + label + '</text></g></g>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + HT + '" role="img" aria-label="Portfolio split by category"><defs>' + defs + '</defs>' +
      '<ellipse cx="' + CX + '" cy="' + (CY + H + 16) + '" rx="150" ry="26" fill="url(#bdFloor)"/>' +
      '<ellipse cx="' + CX + '" cy="' + (CY + H + 12) + '" rx="' + (RX + 22) + '" ry="' + (RY + 12) + '" fill="none" stroke="#c99a2a" stroke-opacity=".16" stroke-dasharray="2 5"/>' +
      body + '</svg>';
  }

  function pick(cat) { picked = cat; paintPick(); }
  function paintPick() {
    const page = document.getElementById('breakdownPage'); if (!page) return;
    const list = groups(), sum = list.reduce((s, g) => s + g.value, 0), g = list.find(x => x.cat === picked);
    page.classList.toggle('has-pick', !!g);
    page.querySelectorAll('.bd-slice,.bd-row').forEach(n => n.classList.toggle('on', !!g && n.dataset.cat === picked));
    $('#bdCenterLabel').textContent = g ? g.cat : 'Total value';
    $('#bdCenterValue').textContent = inr(g ? g.value : sum);
    $('#bdCenterSub').textContent = g ? (g.value / sum * 100).toFixed(1) + '% of portfolio' : holdings.length + ' holdings';
  }
  window.renderBreakdown = renderBreakdown;

  // the summary card opens the breakdown; its own XIRR switch keeps working
  const summary = $('.pf-card');
  if (summary) {
    summary.setAttribute('role', 'button'); summary.setAttribute('tabindex', '0');
    summary.setAttribute('aria-label', 'Portfolio summary. Open breakdown by category');
    const open = e => { if (e.target.closest && e.target.closest('#metricSelect')) return; openPortfolioBreakdown(); };
    summary.addEventListener('click', open);
    summary.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === summary) { e.preventDefault(); openPortfolioBreakdown(); } });
  }
})();
