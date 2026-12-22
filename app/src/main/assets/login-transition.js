/* Two moments around signing in:
   1. When the slide succeeds, a gold-edged circle opens from the knob and carries you to the next screen.
   2. When sign-in is verified, a welcome screen confirms it while the dashboard gets ready behind it,
      then lifts away to reveal it.
   Only size, position and fading are animated, which phones can do without stuttering, and a cover is
   never lifted until the screen underneath has finished loading. */
(function () {
  const device = document.querySelector('.device');
  const slider = document.getElementById('loginSubmit');
  const home = document.getElementById('home');
  if (!device || !slider || !home) return;
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = (cls, html) => {
    const node = document.createElement('div');
    node.className = cls;
    node.innerHTML = html || '';
    document.body.append(node);                   // over the whole screen, not just the app frame
    return node;
  };

  const wait = ms => new Promise(done => setTimeout(done, ms));
  // The sign-in screens are large pictures: decode them once the app is idle so they never appear half-loaded.
  const warm = [];
  (window.requestIdleCallback || (fn => setTimeout(fn, 800)))(() => {
    ['auth-verify-bg.webp', 'auth-lock-bg.webp', 'security-setup-bg.webp'].forEach(src => {
      const img = new Image();
      img.src = src;
      if (img.decode) img.decode().catch(() => {});
      warm.push(img);
    });
  });
  // Resolves once the pictures on the new screen are ready and it has been drawn (never waits over 0.7s).
  function painted() {
    const pictures = [...device.querySelectorAll('.active img')].filter(img => img.offsetParent && img.decode);
    const loaded = Promise.all(pictures.map(img => img.decode().catch(() => {})));
    return Promise.race([loaded, wait(700)]).then(() => new Promise(done => {
      requestAnimationFrame(() => requestAnimationFrame(done));
      setTimeout(done, 120);                                    // if frames are paused
    }));
  }

  // ---- 1. From the slider ----
  let origin = null;
  document.addEventListener('click', e => {
    if (!slider.contains(e.target) || e.detail !== 0) return;   // only a completed slide or the keyboard
    const box = slider.getBoundingClientRect();
    origin = { x: box.left + box.width * .83, y: box.top + box.height / 2 };
    setTimeout(() => { origin = null; }, 0);                    // the sign-in handler runs straight away
  }, true);

  const change = window.transitionChange;
  window.transitionChange = function (update, effect) {
    if (!origin || still()) { change(update, effect); return; }
    const wipe = layer('lt-wipe', '<i></i><i></i>');
    // big enough to reach the farthest corner, with room to spare if the window changes mid-way
    const reach = Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y)) * 1.15;
    wipe.style.setProperty('--x', origin.x + 'px');
    wipe.style.setProperty('--y', origin.y + 'px');
    wipe.style.setProperty('--r', reach + 'px');
    origin = null;
    wait(620).then(() => { update(); return painted(); })
      .catch(() => {})
      .then(() => { wipe.classList.add('out'); return wait(450); })
      .then(() => wipe.remove());
  };

  // ---- 2. Welcome ----
  // Gold sparks thrown out when the tick lands. Fixed pattern, so it looks composed rather than random.
  const sparks = Array.from({ length: 22 }, (_, n) =>
    '<i class="lt-spark' + (n % 3 === 0 ? ' coin' : '') + '" style="--a:' + (n * (360 / 22) + (n % 2 ? 7 : -5)).toFixed(1) +
    'deg;--d:' + (96 + (n * 37) % 74) + 'px;--w:' + ((n * 13) % 9) * 22 + 'ms"></i>').join('');

  const show = window.screen;
  let welcoming = false;
  window.screen = function (id, effect) {
    if (id !== 'home' || home.classList.contains('active')) { show(id, effect); return; }
    if (welcoming) return;
    welcoming = true;
    const name = ((document.querySelector('.profile-name .pr-first') || {}).textContent || '').trim();
    const page = layer('lt-welcome',
      '<div class="lt-door top"></div><div class="lt-door bottom"></div><div class="lt-seam" aria-hidden="true"></div>' +
      '<div class="lt-stage">' +
      '<div class="lt-mark" aria-hidden="true"><span class="lt-rays"></span><span class="lt-flash"></span>' +
      '<span class="lt-wave"></span><span class="lt-wave"></span><span class="lt-ring"></span><span class="lt-halo"></span>' +
      '<span class="lt-core"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>' + sparks + '</div>' +
      '<div class="lt-words" role="status"><p>Signed in</p><h2>Welcome back<span class="lt-name"></span></h2></div>' +
      '<div class="lt-load"><div><i></i></div><small>Loading your portfolio</small></div></div>');
    // The name arrives one letter at a time.
    const slot = page.querySelector('.lt-name');
    slot.setAttribute('aria-label', name);
    [...name].forEach((letter, n) => {
      const span = document.createElement('b');
      span.textContent = letter;
      span.setAttribute('aria-hidden', 'true');
      span.style.setProperty('--n', n);
      slot.append(span);
    });

    const calm = still();
    // Build the dashboard after the burst, while only the loading bar is moving.
    const ready = calm ? 350 : 1400, hold = calm ? 1100 : 2600;
    const shownAt = wait(hold);
    wait(calm ? 0 : 480).then(() => { if (window.sfx) window.sfx('welcome'); if (window.pushNotice) window.pushNotice('Welcome back', 'You are signed in securely.'); });          // as the tick draws
    wait(ready).then(() => { window.applyScreen(id); return painted(); })
      .catch(() => {})
      .then(() => shownAt)
      .then(() => {
        page.querySelector('small').textContent = 'All set';
        page.classList.add('done');
        return wait(calm ? 0 : 220);
      })
      .then(() => {
        page.classList.add('out');                              // the screen parts down the middle
        if (window.sfx) window.sfx('reveal');
        if (!calm && home.animate) {
          home.animate([{ transform: 'scale(1.1)' }, { transform: 'none' }],
            { duration: 820, delay: 200, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        }
        return wait(calm ? 320 : 900);
      })
      .then(() => { page.remove(); welcoming = false; });
  };
})();
