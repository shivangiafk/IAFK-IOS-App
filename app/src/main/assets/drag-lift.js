/* Watchlist drag-lift: hold a scheme until it lifts, then slide it up or down; the others make room and the order is kept.
   Works in the 1D view, which shows your own order (the other periods are sorted by return). Alt + arrows on a keyboard. */
(function () {
  const list = document.getElementById('watchlistFundList');
  if (!list) return;
  const HOLD = 320, SLOP = 8, EDGE = 72;
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };
  const rowsNow = () => [...list.querySelectorAll('.watchlist-row')].filter(r => !r.hidden);
  let timer = 0, press = null, drag = null, eatClick = false;

  const scroller = () => {
    for (let n = list; n && n !== document.body; n = n.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1) return n;
    }
    return document.scrollingElement;
  };
  function move(from, to) {
    const [fund] = watchlistFunds.splice(from, 1);
    watchlistFunds.splice(to, 0, fund);
    saveWatchlist();
    window.renderWatchlist();
  }
  const sorted = () => {
    if (watchlistPeriodIndex === 0) return false;
    if (typeof toast === 'function') toast('Switch to 1D Returns to arrange your own order');
    return true;
  };

  function lift() {
    const row = press.row, rows = rowsNow(), from = rows.indexOf(row);
    if (from < 0 || rows.length < 2 || sorted()) { press = null; return; }
    const box = scroller();
    drag = {
      row, rows, from, to: from, box, y0: press.y, y: press.y, scroll0: box.scrollTop, frame: 0,
      mids: rows.map(r => r.offsetTop + r.offsetHeight / 2),
      step: rows.length > 1 ? Math.abs(rows[1].offsetTop - rows[0].offsetTop) : row.offsetHeight
    };
    press = null;
    eatClick = true;
    list.classList.add('dl-on');
    row.classList.add('dl-lift');
    buzz(14);
    if (window.sfx) window.sfx('tap');
    follow();
  }
  // Put the lifted row under the finger, open a gap where it would land, and scroll when it nears an edge.
  function follow() {
    if (!drag) return;
    const d = drag;
    if (!d.row.isConnected) { end(false); return; }
    const view = d.box.getBoundingClientRect(), top = Math.max(view.top, 0), bottom = Math.min(view.bottom, innerHeight) - 70;
    const push = d.y < top + EDGE ? -(top + EDGE - d.y) : d.y > bottom - EDGE ? d.y - (bottom - EDGE) : 0;
    if (push) d.box.scrollTop += Math.sign(push) * Math.min(12, Math.abs(push) / 6);
    const first = d.mids[0] - d.mids[d.from], last = d.mids[d.mids.length - 1] - d.mids[d.from];
    const raw = d.y - d.y0 + d.box.scrollTop - d.scroll0;
    const dy = raw < first ? first + (raw - first) * .25 : raw > last ? last + (raw - last) * .25 : raw;   // soft stops at the ends
    d.row.style.transform = 'translate3d(0,' + dy + 'px,0)';
    const mid = d.mids[d.from] + dy;
    let to = 0;
    d.mids.forEach((m, i) => { if (i !== d.from && m < mid) to++; });
    if (to !== d.to) { d.to = to; buzz(6); }
    d.rows.forEach((r, i) => {
      if (i === d.from) return;
      const shift = i > d.from && i <= d.to ? -d.step : i < d.from && i >= d.to ? d.step : 0;
      r.style.transform = shift ? 'translate3d(0,' + shift + 'px,0)' : '';
    });
    cancelAnimationFrame(d.frame);
    d.frame = requestAnimationFrame(follow);
  }
  // Let go: the row glides into its slot, then the new order is saved.
  function end(keep) {
    clearTimeout(timer);
    press = null;
    if (!drag) return;
    const d = drag;
    drag = null;
    cancelAnimationFrame(d.frame);
    const to = keep ? d.to : d.from;
    d.row.classList.remove('dl-lift');
    d.row.classList.add('dl-drop');
    d.row.style.transform = 'translate3d(0,' + (d.mids[to] - d.mids[d.from]) + 'px,0)';
    if (!keep) d.rows.forEach(r => { if (r !== d.row) r.style.transform = ''; });
    buzz(8);
    setTimeout(() => {
      list.classList.remove('dl-on');
      d.row.classList.remove('dl-drop');
      d.rows.forEach(r => { r.style.transform = ''; });
      if (to !== d.from && d.row.isConnected) move(d.from, to);
      eatClick = false;
    }, calm() ? 0 : 240);
  }

  function start(e, x, y) {
    const row = e.target.closest('.watchlist-row');
    if (!row || drag || e.target.closest('input,button')) return;
    eatClick = false;
    press = { row, x, y };
    clearTimeout(timer);
    timer = setTimeout(() => { if (press) lift(); }, HOLD);
  }
  function moved(x, y) {
    if (drag) { drag.y = y; return true; }
    // moving before the hold is up means the person is scrolling, not lifting
    if (press && Math.hypot(x - press.x, y - press.y) > SLOP) { clearTimeout(timer); press = null; }
    return false;
  }
  list.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e, e.touches[0].clientX, e.touches[0].clientY); else end(false); }, { passive: true });
  list.addEventListener('touchmove', e => { if (moved(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
  list.addEventListener('touchend', e => { if (drag && e.cancelable) e.preventDefault(); end(true); });
  list.addEventListener('touchcancel', () => end(false));
  list.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    start(e, e.clientX, e.clientY);
    const mm = ev => moved(ev.clientX, ev.clientY), mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); end(true); };
    addEventListener('mousemove', mm); addEventListener('mouseup', mu);
  });
  list.addEventListener('contextmenu', e => { if (e.target.closest('.watchlist-row')) e.preventDefault(); });
  list.addEventListener('dragstart', e => e.preventDefault());
  // the tap that ends a drag must not open the scheme
  list.addEventListener('click', e => { if (eatClick) { e.stopImmediatePropagation(); e.preventDefault(); eatClick = false; } }, true);
  list.addEventListener('keydown', e => {
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!step || !e.altKey) return;
    const rows = rowsNow(), from = rows.indexOf(e.target.closest('.watchlist-row')), to = from + step;
    if (from < 0 || to < 0 || to >= rows.length) return;
    e.preventDefault();
    if (sorted()) return;
    move(from, to);
    rowsNow()[to]?.focus();
  });
})();
