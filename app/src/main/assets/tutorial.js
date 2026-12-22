/* The first time the Watchlist is opened: three short looping demos of the Watchlist gestures. Skippable at any step; shown once. */
(function () {
  const KEY = 'iafk-tut-gestures-v1';
  const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (_) { return false; } };
  const home = document.getElementById('home'), page = document.getElementById('watchlistPage');
  if (!home || !page) return;
  const STEPS = [
    { id: 'invest', title: 'Swipe right to invest', text: 'Choose One Time or SIP for that fund.' },
    { id: 'delete', title: 'Swipe left to delete', text: 'You are asked before anything is removed.' },
    { id: 'move', title: 'Hold to reorder', text: 'Hold a fund until it lifts, then drag it up or down.' }
  ];
  let box = null, at = 0, timer = 0, from = null;

  const card = (cls, logo, name, meta, day, year) => '<div class="tu-row ' + cls + '"><i style="background-image:url(amc-logos/' + logo + '.webp)"></i>' +
    '<span><b>' + name + '</b><small>' + meta + '</small></span><span class="tu-ret"><em' + (day[0] === '-' ? ' class="down"' : '') + '>' + day + '</em><small>1Y <b>' + year + '</b></small></span></div>';
  // the same raised keys and icons the Watchlist slides out (swipe.css styles both)
  const key = (cls, label, d) => '<div class="sw-btn ' + cls + '"><i class="sw-disc"><svg viewBox="0 0 24 24"><path d="' + d + '"/></svg></i><span>' + label + '</span></div>';
  const KEYS = '<div class="sw-under"><div class="sw-side sw-left">' +
    key('sw-once', 'One Time', 'M7 5h10M7 9.5h10M7 5c8 0 8 9 0 9l8 6') +
    key('sw-sip', 'SIP', 'M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500') +
    '</div><div class="sw-side sw-right">' + key('sw-del', 'Delete', 'M4 7h16M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500M10 11v5M14 11v5') + '</div></div>';
  function draw() {
    const s = STEPS[at], last = at === STEPS.length - 1;
    box.dataset.step = s.id;
    box.querySelector('.tu-stage').innerHTML = KEYS +
      card('tu-main', 'sbi-mf', 'SBI Mutual Funds', 'Equity • Flexi Cap', '+0.46%', '+15.94%') +
      card('tu-next', 'uti-mf', 'UTI Gold ETF FoF', 'Commodities • Gold', '-0.96%', '+10.42%') +
      '<span class="tu-finger"></span>';
    box.querySelector('h2').textContent = s.title;
    box.querySelector('p').textContent = s.text;
    box.querySelectorAll('.tu-dots i').forEach((d, i) => d.classList.toggle('on', i === at));
    box.querySelector('.tu-go').textContent = last ? 'Got it' : 'Next';
    box.querySelector('.tu-skip').hidden = last;
  }
  function close() {
    if (!box) return;
    try { localStorage.setItem(KEY, '1'); } catch (_) {}
    const b = box; box = null;
    b.classList.add('out');
    setTimeout(() => b.remove(), 260);
    if (from && from.isConnected) from.focus({ preventScroll: true });
  }
  function show() {
    if (box || seen()) return;
    from = document.activeElement;
    at = 0;
    box = document.createElement('div');
    box.className = 'tu';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'tuTitle');
    box.innerHTML = '<div class="tu-card"><small class="tu-kicker">Watchlist tips</small><div class="tu-stage" aria-hidden="true"></div>' +
      '<h2 id="tuTitle"></h2><p></p><div class="tu-dots" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<div class="tu-actions"><button type="button" class="tu-skip">Skip</button><button type="button" class="tu-go"></button></div></div>';
    box.querySelector('.tu-skip').onclick = close;
    box.querySelector('.tu-go').onclick = () => { if (at === STEPS.length - 1) close(); else { at++; draw(); } };
    box.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      const all = [...box.querySelectorAll('button:not([hidden])')], i = all.indexOf(document.activeElement);
      e.preventDefault();
      all[(i + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus();
    });
    (document.querySelector('.device') || document.body).append(box);
    draw();
    box.querySelector('.tu-go').focus({ preventScroll: true });
  }
  // Wait until the person is really on the home screen: no lock, no permission questions in front of it.
  const ready = () => home.classList.contains('active') && page.classList.contains('active') && !document.getElementById('permGate') &&
    !document.documentElement.classList.contains('perm-open') && (document.getElementById('appLock')?.hidden ?? true);
  function check() {
    clearTimeout(timer);
    timer = 0;
    if (seen() || box) return;
    if (ready()) timer = setTimeout(() => { if (ready()) show(); }, 500);   // let the tab finish sliding in
  }
  const watch = new MutationObserver(check);
  watch.observe(home, { attributes: true, attributeFilter: ['class'] });
  watch.observe(page, { attributes: true, attributeFilter: ['class'] });
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  watch.observe(document.body, { childList: true });
  const lock = document.getElementById('appLock');
  if (lock) watch.observe(lock, { attributes: true, attributeFilter: ['hidden'] });
  const back = window.handleBack;
  window.handleBack = function () { if (box) { close(); return true; } return back ? back.apply(this, arguments) : false; };
  check();
})();
