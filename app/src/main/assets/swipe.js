/* Watchlist swipes: right shows One Time and SIP, left shows Delete (swipe far to delete straight away; it still asks).
   The row slides and the actions grow in the space it leaves. Hold-and-drag (drag-lift.js) keeps vertical moves. */
(function () {
  const list = document.getElementById('watchlistFundList');
  if (!list) return;
  const INVEST_W = 172, DELETE_W = 96, START = 10;
  let row = null, under = null, x0 = 0, y0 = 0, base = 0, dx = 0, axis = '', eatClick = false, moved = false;

  const fundOf = r => {
    const period = WATCHLIST_PERIODS[watchlistPeriodIndex], funds = watchlistFunds.slice();
    if (watchlistPeriodIndex > 0) funds.sort((a, b) => (b.returns[period] ?? -999) - (a.returns[period] ?? -999));
    return funds[[...list.querySelectorAll('.watchlist-row')].indexOf(r)];
  };
  const icon = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  function action(cls, label, svg, run) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sw-btn ' + cls;
    b.innerHTML = '<i class="sw-disc">' + icon(svg) + '</i><span>' + label + '</span>';
    b.addEventListener('click', e => { e.stopPropagation(); run(); });
    return b;
  }
  function build(r) {
    const fund = fundOf(r);
    const u = document.createElement('div');
    u.className = 'sw-under';
    u.style.top = r.offsetTop + 'px';
    u.style.height = r.offsetHeight + 'px';
    const invest = document.createElement('div'); invest.className = 'sw-side sw-left';
    invest.append(
      action('sw-once', 'One Time', 'M7 5h10M7 9.5h10M7 5c8 0 8 9 0 9l8 6', () => { close(); flows.oneTime(fund.name); }),
      action('sw-sip', 'SIP', 'M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500', () => { close(); flows.startSip(fund.name); }));
    const del = document.createElement('div'); del.className = 'sw-side sw-right';
    del.append(action('sw-del', 'Delete', 'M4 7h16M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500M10 11v5M14 11v5', () => remove(fund)));
    u.append(invest, del);
    list.append(u);
    return u;
  }
  function remove(fund) {
    close();
    selectedWatchlistIds.clear();
    selectedWatchlistIds.add(fund.id);
    window.deleteSelectedWatchlistFunds();   // asks first
  }
  function paint(v, glide) {
    if (!row || !under) return;
    row.classList.toggle('sw-glide', !!glide);
    under.classList.toggle('sw-glide', !!glide);
    row.style.transform = v ? 'translate3d(' + v + 'px,0,0)' : '';
    under.children[0].style.width = Math.max(0, v) + 'px';
    under.children[1].style.width = Math.max(0, -v) + 'px';
    under.classList.toggle('sw-full', -v > row.offsetWidth * .55);
    under.children[0].inert = v < INVEST_W - 1;
    under.children[1].inert = -v < DELETE_W - 1;
  }
  function close() {
    if (!row) return;
    const r = row, u = under;
    paint(0, true);
    row = under = null; base = 0;
    setTimeout(() => { u.remove(); r.classList.remove('sw-on', 'sw-glide'); }, 240);
  }
  function settle() {
    if (!row) return;
    const w = row.offsetWidth;
    if (-dx > w * .55) { const fund = fundOf(row); remove(fund); return; }
    base = dx > INVEST_W * .4 ? INVEST_W : -dx > DELETE_W * .4 ? -DELETE_W : 0;
    if (!base) { close(); return; }
    paint(base, true);
    if (navigator.vibrate) navigator.vibrate(8);
  }

  function start(target, x, y) {
    if (target.closest('.sw-under') || watchlistEditing) return false;
    const r = target.closest('.watchlist-row');
    if (row && r !== row) close();
    if (!r) return false;
    x0 = x; y0 = y; axis = ''; moved = false; eatClick = false;
    start.row = r;
    return true;
  }
  function move(x, y) {
    const r = start.row;
    if (!r || list.classList.contains('dl-on')) return false;
    const mx = x - x0, my = y - y0;
    if (!axis) {
      if (Math.abs(mx) < START && Math.abs(my) < START) return false;
      axis = Math.abs(mx) > Math.abs(my) * 1.4 ? 'x' : 'y';
      if (axis === 'x') {
        if (row !== r) { row = r; under = build(r); r.classList.add('sw-on'); base = 0; }
      }
    }
    if (axis !== 'x' || !row) return false;
    moved = true;
    const w = row.offsetWidth, raw = base + mx;
    dx = raw > INVEST_W ? INVEST_W + (raw - INVEST_W) * .2 : Math.max(-w, raw);   // the invest side stops softly
    paint(dx, false);
    return true;
  }
  function end() {
    if (start.row && axis === 'x' && moved) { eatClick = true; settle(); }
    else if (start.row && row === start.row && !moved) { eatClick = true; close(); }   // a tap on an open row closes it
    start.row = null;
  }
  list.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.target, e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  list.addEventListener('touchmove', e => { if (move(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
  list.addEventListener('touchend', e => { if (moved && e.cancelable) e.preventDefault(); end(); });
  list.addEventListener('touchcancel', () => { if (axis === 'x') { dx = base; settle(); } start.row = null; });
  list.addEventListener('mousedown', e => {
    if (e.button !== 0 || !start(e.target, e.clientX, e.clientY)) return;
    const mm = ev => move(ev.clientX, ev.clientY), mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); end(); };
    addEventListener('mousemove', mm); addEventListener('mouseup', mu);
  });
  list.addEventListener('click', e => { if (eatClick && !e.target.closest('.sw-under')) { e.stopImmediatePropagation(); e.preventDefault(); } eatClick = false; }, true);
  list.addEventListener('keydown', e => {
    const r = e.target.closest('.watchlist-row');
    if (r && e.key === 'Delete' && !watchlistEditing) { e.preventDefault(); remove(fundOf(r)); }
  });
  document.addEventListener('pointerdown', e => { if (row && !list.contains(e.target)) close(); }, true);
  // a redraw of the list takes the open row with it
  new MutationObserver(() => { if (row && !row.isConnected) { row = under = null; base = 0; start.row = null; } }).observe(list, { childList: true });
})();
