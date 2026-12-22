/* Preferences: what the person has switched on or off in Settings. Kept on this phone only, and read
   by the rest of the app through window.prefs. Loaded first so every other script sees the right values. */
(function () {
  const KEY = 'iafk-prefs-v1';
  const DEFAULTS = { sound: true, volume: 'normal', haptics: true, notify: false, calm: false, hide: false, light: false };
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {}
  delete saved.light;                      // the theme is never kept between launches: the app always opens in dark
  const values = Object.assign({}, DEFAULTS, saved);
  // a choice made in Settings lasts until the app is closed
  try { values.light = sessionStorage.getItem('iafk-light') === '1'; } catch (_) {}

  // Dark and light don't snap. Repainting every screen makes a phone stall for a moment, so a curtain covers the
  // app first, the theme changes behind it, and the curtain moves on: ivory rising like a sunrise for light, black
  // falling like nightfall for dark. Only the curtain's transform moves, which stays smooth on any Android version.
  // Colours are set here, not in a stylesheet, so the curtain keeps its own look while the theme changes under it.
  let wiping = 0, curtain = null;
  function bars() { if (window.NativeTheme) { try { window.NativeTheme.set(!!values.light); } catch (_) {} } }
  const SUN = '<circle cx="32" cy="32" r="12" fill="#e9ab17"/><g stroke="#e9ab17" stroke-width="4" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.600 13.600l5.700 5.700M44.700 44.700l5.700 5.700M50.400 13.600l-5.700 5.700M19.300 44.700l-5.700 5.700"/></g>';
  const MOON = '<path d="M40 8a24 24 0 1 0 16 38A20 20 0 0 1 40 8z" fill="#ffd861"/><circle cx="50" cy="16" r="2.500" fill="#fff4cc"/><circle cx="56" cy="30" r="1.600" fill="#fff4cc"/>';
  function repaint() {
    const root = document.documentElement, light = !!values.light;
    const changes = root.classList.contains('theme-light') !== light;
    if (curtain) { curtain.remove(); curtain = null; }
    if (!changes || document.hidden || !document.body.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      wiping = 0; root.classList.remove('theme-wiping'); apply(); return;
    }
    const run = ++wiping, H = window.innerHeight, CAP = 120, dir = light ? 1 : -1;   // 1 rises, -1 falls
    const box = curtain = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483600;overflow:hidden;touch-action:none';
    const sheet = document.createElement('div');
    sheet.style.cssText = 'position:absolute;left:-25%;width:150%;top:-' + CAP + 'px;height:' + (H + CAP * 2) + 'px;border-radius:50% / ' + CAP + 'px;will-change:transform;' +
      (light ? 'background:linear-gradient(180deg,#fffaf0,#ffffff 55%,#fff3cf);box-shadow:0 0 0 2px #e9ab17,0 0 36px 6px #f3c23c99'
             : 'background:linear-gradient(180deg,#17120a,#000 45%,#0b0803);box-shadow:0 0 0 2px #e8b92a,0 0 36px 6px #d9a52966');
    const mark = document.createElement('div');
    mark.style.cssText = 'position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;opacity:0;will-change:transform,opacity';
    mark.innerHTML = '<svg viewBox="0 0 64 64" width="76" height="76" style="display:block;overflow:visible">' + (light ? SUN : MOON) + '</svg>';
    box.append(sheet, mark);
    document.body.append(box);
    const from = dir > 0 ? H + CAP : -(H + CAP * 2), to = dir > 0 ? -(H + CAP * 2) : H + CAP;
    const slide = (a, b, time, easing) => sheet.animate([{ transform: 'translate3d(0,' + a + 'px,0)' }, { transform: 'translate3d(0,' + b + 'px,0)' }], { duration: time, easing, fill: 'both' });
    slide(from, 0, 360, 'cubic-bezier(.5,0,.2,1)');
    mark.animate([{ opacity: 0, transform: 'translate3d(0,' + dir * 60 + 'px,0) scale(.5) rotate(' + -90 * dir + 'deg)' }, { opacity: 1, transform: 'none' }],
      { duration: 340, delay: 170, easing: 'cubic-bezier(.25,1.3,.5,1)', fill: 'both' });
    setTimeout(() => {
      if (run !== wiping) return;
      root.classList.add('theme-wiping');
      apply();
      bars();
      // let the new theme finish painting behind the curtain before it moves away
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
        if (run !== wiping) return;
        slide(0, to, 420, 'cubic-bezier(.6,0,.25,1)');
        mark.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,' + -dir * 70 + 'px,0) scale(.8)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
        setTimeout(() => { if (run !== wiping) return; box.remove(); curtain = null; wiping = 0; root.classList.remove('theme-wiping'); }, 440);
      }, 120)));
    }, 520);
  }

  function apply() {
    const root = document.documentElement;
    root.classList.toggle('pref-calm', !!values.calm);
    root.classList.toggle('pref-hide', !!values.hide);
    root.classList.toggle('theme-light', !!values.light);
    if (!wiping) bars();
    const bar = document.querySelector('meta[name=theme-color]');
    if (bar) {
      if (!bar.dataset.dark) bar.dataset.dark = bar.getAttribute('content') || '';
      bar.setAttribute('content', values.light ? '#ffffff' : bar.dataset.dark);
    }
  }
  window.prefs = {
    get: key => values[key],
    set(key, value) {
      values[key] = value;
      if (key === 'light') { try { sessionStorage.setItem('iafk-light', value ? '1' : '0'); } catch (_) {} }
      const kept = Object.assign({}, values); delete kept.light;
      try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (_) {}
      repaint();
    },
    reset() { Object.assign(values, DEFAULTS); try { localStorage.removeItem(KEY); sessionStorage.removeItem('iafk-light'); } catch (_) {} repaint(); },
    isDefault: () => Object.keys(DEFAULTS).every(key => values[key] === DEFAULTS[key])
  };

  // Vibration is silent whenever it is switched off, whichever screen asks for it.
  if (navigator.vibrate) {
    const vibrate = navigator.vibrate.bind(navigator);
    navigator.vibrate = pattern => (values.haptics ? vibrate(pattern) : false);
  }
  // "Reduce animations" also reaches the screens that check the phone's own reduce-motion setting.
  const ask = window.matchMedia.bind(window);
  window.matchMedia = query => {
    const real = ask(query);
    if (!/prefers-reduced-motion\s*:\s*reduce/.test(query)) return real;
    return new Proxy(real, { get: (target, key) => {
      if (key === 'matches') return values.calm || target.matches;
      const v = target[key]; return typeof v === 'function' ? v.bind(target) : v;
    } });
  };
  apply();
})();
