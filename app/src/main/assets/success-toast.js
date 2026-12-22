/* Messages for adding to and removing from the cart and watchlist. Slides down from the top so it never
   covers One Time / SIP. successToast('cart' | 'watch', fundName, { viewCart: false })
   Passing { undo: fn } shows the "Removed" version with an Undo button. */
(function () {
  const anchor = document.getElementById('toast');
  if (!anchor) return;
  const box = document.createElement('div');
  box.className = 'ok-toast';
  box.innerHTML = '<span class="ok-art" aria-hidden="true"><img alt=""><i><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></i></span>' +
    '<span class="ok-copy" role="status"><strong></strong><small></small></span>' +
    '<button type="button" class="ok-view">View cart</button><span class="ok-time" aria-hidden="true"></span>';
  anchor.after(box);
  const view = box.querySelector('.ok-view');
  const mark = box.querySelector('path');
  let timer, action, ends = 0;
  const hide = () => { clearTimeout(timer); box.classList.remove('show'); };
  const wait = ms => { clearTimeout(timer); ends = Date.now() + ms; timer = setTimeout(hide, ms); };

  // Swipe left or right to dismiss. The countdown holds while a finger is on the message.
  let drag = null;
  const rest = () => { box.classList.remove('dragging', 'held'); box.style.translate = box.style.opacity = ''; };
  box.addEventListener('pointerdown', e => {
    if (drag || e.button || e.target.closest('button') || !box.classList.contains('show')) return;
    drag = { id: e.pointerId, x: e.clientX, at: e.timeStamp, dx: 0, left: Math.max(600, ends - Date.now()) };
    clearTimeout(timer);
    box.classList.add('dragging', 'held');
    try { box.setPointerCapture(e.pointerId); } catch (err) {}
  });
  box.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x;
    box.style.translate = drag.dx + 'px 0';
    box.style.opacity = Math.max(.25, 1 - Math.abs(drag.dx) / box.offsetWidth);
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, at, left } = drag;
    drag = null;
    box.classList.remove('dragging');
    const far = Math.abs(dx) > box.offsetWidth * .28;
    const flick = Math.abs(dx) > 30 && Math.abs(dx) / Math.max(1, e.timeStamp - at) > .5;
    if (e.type === 'pointerup' && (far || flick)) {
      box.style.translate = (dx < 0 ? -115 : 115) + '% 0';
      box.style.opacity = 0;
      timer = setTimeout(() => { box.classList.add('dragging'); hide(); rest(); void box.offsetWidth; box.classList.remove('dragging'); }, 240);
    } else {
      rest();
      wait(left);
    }
  };
  box.addEventListener('pointerup', release);
  box.addEventListener('pointercancel', release);
  view.addEventListener('click', () => { hide(); if (action) action(); });

  window.successToast = function (kind, fund, options) {
    anchor.classList.remove('show');
    box.querySelector('img').src = kind === 'cart' ? 'cart-badge.webp' : 'watch-badge.webp';
    const undo = options && options.undo;
    const place = kind === 'cart' ? 'cart' : 'watchlist';
    box.querySelector('strong').textContent = (undo ? 'Removed from ' : 'Added to ') + place;
    box.querySelector('small').textContent = fund;
    box.classList.toggle('removed', Boolean(undo));
    // Over the "Add funds" sheet the message sits at the very top, above the sheet's close button.
    const sheet = document.getElementById('watchlistDialog');
    box.classList.toggle('high', Boolean(sheet && !sheet.hidden));
    mark.setAttribute('d', undo ? 'M6 12h12' : 'm5 12.5 4.5 4.5L19 7.5');
    view.textContent = undo ? 'Undo' : 'View cart';
    view.hidden = !undo && (kind !== 'cart' || Boolean(options && options.viewCart === false));
    action = undo ? () => { undo(); window.successToast(kind, fund); } : () => flows.showCart();
    clearTimeout(timer);
    drag = null;
    rest();
    box.classList.remove('show');
    void box.offsetWidth;                       // restart the entrance if one is already showing
    box.classList.add('show');
    wait(undo ? 4500 : 3200);                               // longer when there is something to undo
  };
})();
