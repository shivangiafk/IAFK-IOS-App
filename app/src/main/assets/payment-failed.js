/* Payment failed: shown instead of the success screen when a payment is declined. Nothing is charged
   and no order is placed, so "Try again" goes straight back to where the person was. */
(function () {
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, ...kids) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...kids);
    return node;
  };
  const press = (cls, run, ...kids) => {
    const b = el('button', cls, ...kids);
    b.type = 'button';
    b.addEventListener('click', run);
    return b;
  };
  const icon = (cls, path) => {
    const box = el('span', cls);
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
    return box;
  };
  const coinImage = () => {
    const img = el('img', '');
    img.src = 'fail-coin.webp';
    img.alt = '';
    img.draggable = false;
    return img;
  };
  new Image().src = 'fail-coin.webp';

  // The demo has no real bank: any amount ending in 99 (₹599, ₹4,999) is declined.
  window.paymentDeclined = amount => Math.floor(amount) % 100 === 99;

  /* The one thing someone needs to know here is whether their money left. So the screen shows it:
     the amount sets off from the bank towards the fund, hits the block, and comes back. */
  window.paymentFailedView = function ({ amount, method, onRetry, onChange, onOrders }) {
    const shards = [[-168, 104], [-138, 128], [-104, 96], [-74, 122], [-40, 108], [-12, 134], [196, 112], [18, 100]].map(([a, d], i) => {
      const s = el('i', 'pf-shard');
      s.style.cssText = '--a:' + a + 'deg;--d:' + d + 'px;--w:' + (i % 3) * 35 + 'ms';
      return s;
    });
    const art = el('div', 'pf-art', el('i', 'pf-ring'), el('i', 'pf-ring pf-ring2'), el('i', 'pf-ripple'), el('i', 'pf-ripple pf-ripple2'),
      ...shards, el('div', 'pf-coin', coinImage(), el('i', 'pf-blink')));
    art.setAttribute('aria-hidden', 'true');
    const back = press('pf-back', onRetry, icon('', 'M15.5 4 7.5 12l8 8'));
    back.setAttribute('aria-label', 'Back');

    const stop = (cls, path, name) => el('div', 'pf-stop ' + cls, icon('pf-node', path), el('span', 'pf-name', name));
    const wire = el('div', 'pf-wire',
      el('i', 'pf-line pf-sent'), el('i', 'pf-line pf-never'),
      icon('pf-block', 'm7 7 10 10M17 7 7 17'),
      el('div', 'pf-travel', el('b', 'pf-token', '₹')));
    wire.setAttribute('aria-hidden', 'true');
    const path = el('div', 'pf-path',
      stop('pf-from', 'M3.5 9.5 12 4l8.5 5.5zM6 12v5m4-5v5m4-5v5m4-5v5M4 20h16', 'Your bank'),
      wire,
      stop('pf-to', 'M5 19V13m7 6V9m7 10V5', 'AMC'));

    const safe = el('p', 'pf-safe', icon('', 'm5 12.5 4.5 4.5L19 7.5'), el('span', '', el('strong', '', amount), ' is still in your account'));

    const title = el('h2', '', 'Payment didn’t go through');
    const root = el('div', 'pf',
      back, art, title,
      el('p', 'pf-why', 'Your bank declined it.', el('br', ''), 'You haven’t been charged.'),
      el('div', 'pf-card', path, safe),
      press('pf-retry', onRetry, 'Try again'),
      press('pf-orders', onOrders, 'View orders'));
    root.setAttribute('role', 'alert');

    // a soft note as the money gets home
    if (!still()) setTimeout(() => { if (root.isConnected && window.sfx) window.sfx('safe'); }, 2380);
    return root;
  };

  /* A red circle grows out of the slider and the coin leaps out of it, spinning. The screen is swapped
     underneath, the circle melts away while the coin flies to its own spot, and it lands there exactly as the
     screen's impact begins, so the two read as one movement. */
  window.paymentFailSweep = function (from, change) {
    if (still() || !document.body.animate) { if (window.sfx) window.sfx('fail'); change(); return; }
    const box = from.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20;
    const size = Math.min(innerWidth * .46, 190);
    const cx = innerWidth / 2, cy = innerHeight * .34;

    const veil = el('div', 'pf-veil');
    const coin = el('div', 'pf-leap', coinImage());
    coin.style.cssText = 'width:' + size + 'px;left:' + (cx - size / 2) + 'px;top:' + (cy - size / 2) + 'px';
    veil.setAttribute('aria-hidden', 'true');
    coin.setAttribute('aria-hidden', 'true');
    document.body.append(veil, coin);

    const at = r => 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)';
    veil.animate([{ clipPath: at(box.width / 3) }, { clipPath: at(far) }], { duration: 440, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
    const start = 'translate(' + (x - cx) + 'px,' + (y - cy) + 'px) scale(' + box.width / size + ')';
    coin.animate([{ transform: start + ' rotate(-200deg)' }, { transform: 'translate(0,0) scale(1.12) rotate(-14deg)' }],
      { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });

    let root = null, done = false;
    function land() {
      if (done) return;
      done = true;
      coin.remove();
      if (window.sfx) window.sfx('fail');
      if (navigator.vibrate) navigator.vibrate([60, 50, 60]);
      if (!root || !root.isConnected) return;
      root.classList.remove('pf-wait');
      // skip the screen's own drop: the coin has just made it, so carry on from the moment of impact
      root.getAnimations({ subtree: true }).forEach(a => { a.currentTime = 500; });
    }

    setTimeout(() => {
      change();
      root = document.querySelector('#flowPage .pf');
      let spot = null;
      if (root) {
        // the usual page-change blur would fight this transition
        root.parentElement.getAnimations().forEach(a => a.cancel());
        root.classList.add('pf-measure');
        spot = root.querySelector('.pf-coin img').getBoundingClientRect();
        root.classList.remove('pf-measure');
        root.classList.add('pf-wait');
      }
      veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = () => veil.remove();
      if (spot && spot.width) {
        const from_ = getComputedStyle(coin).transform;
        const to = 'translate(' + (spot.left + spot.width / 2 - cx) + 'px,' + (spot.top + spot.height / 2 - cy) + 'px) scale(' + spot.width / size + ')';
        coin.getAnimations().forEach(a => a.cancel());
        coin.animate([{ transform: from_ }, { transform: to }], { duration: 420, easing: 'cubic-bezier(.6,0,.9,.55)', fill: 'forwards' });
      }
      setTimeout(land, 420);
      setTimeout(() => veil.remove(), 700);        // in case frames were paused
    }, 460);
  };
})();
