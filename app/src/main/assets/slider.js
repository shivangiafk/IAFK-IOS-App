/* Slide to sign in. At rest the supplied artwork is shown as is; while moving it is swapped for the same
   artwork split into track, label and gold knob. The knob follows the finger exactly, then a spring takes
   over, carrying the speed of the swipe. A quick flick past halfway is enough. Completing the slide clicks
   the button, so the existing sign-in code runs unchanged. */
(function () {
  const btn = document.getElementById('loginSubmit');
  if (!btn || !btn.classList.contains('login-slide')) return;
  // sizes are in artwork units: 578 to the button's height, so the ends keep their shape at any width
  const units = () => (btn.offsetWidth || 328) * 578 / (btn.offsetHeight || 66);
  const travel = () => 1 - 700 / units();   // knob travel as a share of the button's width
  const DONE_AT = .8;                  // let go beyond this and it completes
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let p = 0, speed = 0, drag = null, busy = false, frame = 0, timers = [];

  // A ring that bursts and a tick that replaces the arrow once the slide is complete.
  btn.insertAdjacentHTML('beforeend', '<i class="slide-burst" aria-hidden="true"></i><i class="slide-done" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></i>');

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };

  function set(value) {
    p = value;
    const shown = Math.min(1, Math.max(0, p));
    btn.style.setProperty('--p', p.toFixed(4));
    btn.style.setProperty('--g', shown.toFixed(4));
    // the knob wipes the label away as it passes over it (artwork pixels)
    const cut = Math.min(1, Math.max(0, (609 + (units() - 700) * shown - 40 - (units() / 2 - 296)) / 1182));
    btn.style.setProperty('--cut', (cut * 100).toFixed(2) + '%');
  }

  const stop = () => { cancelAnimationFrame(frame); frame = 0; };

  // Spring toward a position. Stiffness and damping are tuned for a quick settle with barely any overshoot.
  function glide(to, stiffness, damping, rest) {
    stop();
    if (still) { speed = 0; set(to); if (rest) rest(); return; }
    let last = performance.now();
    const step = now => {
      let left = Math.min(.064, Math.max(0, (now - last) / 1000));
      last = now;
      let x = p;
      while (left > 0) {
        const dt = Math.min(left, 1 / 120);
        speed += (stiffness * (to - x) - damping * speed) * dt;
        x += speed * dt;
        left -= dt;
      }
      if (Math.abs(to - x) < .001 && Math.abs(speed) < .02) { speed = 0; frame = 0; set(to); if (rest) rest(); return; }
      set(Math.min(1.025, Math.max(-.025, x)));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function springBack() {
    busy = false;                      // it can be caught again on the way back
    btn.classList.remove('dragging', 'complete', 'armed');
    glide(0, 230, 24, () => { if (!drag) btn.classList.remove('moving'); });
  }

  function formReady() {
    if (window.SKIP_LOGIN_DETAILS) return true;
    const digits = document.getElementById('loginPhone').value.replace(/\D/g, '');
    return digits.length >= 4 && digits.length <= 15 && !!document.getElementById('loginOtp').value.trim();
  }

  function complete() {
    busy = true; clear();
    btn.classList.remove('dragging');
    btn.classList.add('moving', 'armed');
    glide(1, 300, 32);
    later(() => { btn.classList.add('complete'); buzz(35); if (window.sfx) window.sfx('slide'); }, 240);
    later(() => {
      stop(); set(1);                  // in case frames were paused
      const ok = formReady();
      btn.click();                     // the original sign-in handler
      later(springBack, ok ? 1400 : 300);
    }, 640);
  }

  // A small nudge that shows which way to go.
  function hint() {
    if (still || busy || drag || frame || p !== 0 || !btn.offsetParent) return;
    btn.classList.add('moving');
    speed = 0;
    glide(.13, 120, 17);
    later(() => { if (!drag && !busy) springBack(); }, 360);
  }

  btn.addEventListener('pointerdown', e => {
    if (busy || drag || e.button > 0) return;
    const box = btn.getBoundingClientRect();
    if (e.clientX - box.left > box.width * (.42 + travel() * Math.max(0, p))) return;     // must start on the knob
    clear(); stop(); speed = 0;
    btn.classList.add('moving', 'dragging');
    const span = box.width * travel();
    drag = { id: e.pointerId, x: e.clientX - p * span, span, last: p, time: e.timeStamp, moved: false };
    try { btn.setPointerCapture(e.pointerId); } catch (_) {}
  });
  btn.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    let next = (e.clientX - drag.x) / drag.span;
    // past either end the knob resists instead of stopping dead
    if (next > 1) next = 1 + Math.min(.025, (next - 1) * .15);
    if (next < 0) next = Math.max(-.025, next * .15);
    const dt = (e.timeStamp - drag.time) / 1000;
    if (dt > .004) { speed = speed * .3 + ((next - drag.last) / dt) * .7; drag.last = next; drag.time = e.timeStamp; }
    if (Math.abs(next) > .02) drag.moved = true;
    set(next);
    const armed = next >= DONE_AT;
    if (armed !== btn.classList.contains('armed')) { btn.classList.toggle('armed', armed); if (armed) buzz(15); }
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, time } = drag;
    drag = null;
    if (e.timeStamp - time > 90) speed = 0;                  // the finger paused before lifting
    speed = Math.min(6, Math.max(-6, speed));
    const flung = p > .45 && p + speed * .14 >= 1;
    if (e.type === 'pointerup' && (p >= DONE_AT || flung)) complete();
    else if (!moved) { btn.classList.remove('dragging'); set(0); hint(); }
    else springBack();
  }
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);

  // A tap or mouse click must not sign in; keyboard activation and the slider's own click still do.
  document.addEventListener('click', e => {
    if (!btn.contains(e.target) || e.detail === 0) return;
    e.preventDefault(); e.stopImmediatePropagation();
    hint();
  }, true);

  // Lets auto-fetched OTP move the knob across before signing in.
  window.slideSignIn = () => { if (!busy) complete(); };

  if (!still) setInterval(hint, 4800);
  set(0);
})();
