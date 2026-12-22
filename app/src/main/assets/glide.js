/* One gold pill that moves between the choices of a segmented control or tab row. It stretches like elastic: the front edge
   leaps to the new choice while the back edge holds on, so the pill spans the gap, then the back edge snaps in, the pill
   squashes against the landing and settles. The pill spans the whole control and only its visible window (clip-path) moves,
   so corners never distort. Screens that redraw after a choice still move, because the last spot is remembered by name. */
(function () {
  const GROUPS = '.st-pick-row,.cart-mode,.cart-fchips,.cart-wds,.pc-seg,.sip-tabs,.od-tabs,.sc-tabs';
  const CHOSEN = ':scope>button.on,:scope>button.selected,:scope>button[aria-checked="true"],:scope>button[aria-selected="true"],:scope>button[aria-pressed="true"]';
  const TIME = 640;
  const last = new Map();                       // name -> { to, from, start }
  let tapped = 0, queued = false;
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) tapped = performance.now(); }, true);

  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = v => v < .5 ? 4 * v * v * v : 1 - Math.pow(2 - 2 * v, 3) / 2;           // in-out cubic
  // Eased walk through [time, value] stops.
  const track = stops => u => {
    const i = stops.findIndex((k, n) => n && u <= k[0]), a = stops[i - 1], b = stops[i];
    return a[1] + (b[1] - a[1]) * ease(clamp01((u - a[0]) / (b[0] - a[0])));
  };
  const wide = track([[0, 1], [.5, 1], [.68, .8], [.84, 1.07], [1, 1]]);
  const tall = track([[0, 1], [.34, .68], [.5, .74], [.68, 1.14], [.84, .95], [1, 1]]);
  // Where the pill's four numbers are, t milliseconds into a move.
  function at(move, t) {
    const a = move.from, b = move.to;
    if (!a || t >= TIME) return b;
    const u = t / TIME, mix = (from, to, p) => from + (to - from) * p;
    const lead = 1 - Math.pow(1 - clamp01(u / .42), 3), trail = ease(clamp01((u - .24) / .44));
    const right = b.l + b.r >= a.l + a.r;
    const l = mix(a.l, b.l, right ? trail : lead), r = mix(a.r, b.r, right ? lead : trail);
    const c = (l + r) / 2, half = (r - l) / 2 * wide(u);
    const h = Math.min(move.H, mix(a.h, b.h, lead) * tall(u));
    const y = Math.max(0, Math.min(move.H - h, mix(a.y + a.h / 2, b.y + b.h / 2, lead) - h / 2));
    // Never past the outermost choices: at either end it flattens against the wall.
    return { l: Math.max(move.lo, c - half), r: Math.min(move.hi, c + half), y, h };
  }
  const clip = (p, W, H) => 'inset(' + p.y.toFixed(2) + 'px ' + (W - p.r).toFixed(2) + 'px ' +
    (H - p.y - p.h).toFixed(2) + 'px ' + p.l.toFixed(2) + 'px round var(--gl-r,9px))';

  // While the pill travels, each label takes its colours from what is behind it: the chosen look on the pill, the resting
  // look off it. Both looks are read from the control itself, so every bar keeps its own palette in either theme.
  const parts = b => [b, ...b.querySelectorAll('*')];
  function look(button) {
    const icon = button.querySelector('svg'), s = icon && getComputedStyle(icon);
    return { color: getComputedStyle(button).color, stroke: s && s.stroke !== 'none' ? s.stroke : '' };
  }
  const FRAME = ['background', 'border-color', 'box-shadow'];
  function paint(button, style, onPill) {
    // A choice with its own face (the basket's chips) turns clear while the pill is behind it, or it would hide the stretch.
    FRAME.forEach(p => style && onPill ? button.style.setProperty(p, p === 'box-shadow' ? 'none' : 'transparent', 'important') : button.style.removeProperty(p));
    parts(button).forEach(el => {
      if (!style) { el.style.removeProperty('color'); el.style.removeProperty('stroke'); el.style.removeProperty('transition'); return; }
      el.style.setProperty('transition', 'color .08s linear, stroke .08s linear', 'important');
      el.style.setProperty('color', style.color, 'important');
      if (style.stroke && el.tagName === 'svg') el.style.setProperty('stroke', style.stroke, 'important');
    });
  }
  function follow(group, pill, anim, move) {
    pill.glRun = anim;
    const buttons = [...group.querySelectorAll(':scope>button')];
    const chosen = group.querySelector(CHOSEN), other = buttons.find(b => b !== chosen && !b.disabled);
    if (!chosen || !other) return;
    buttons.forEach(b => paint(b, null));
    group.classList.add('gl-probe');                         // read the settled colours, not ones mid-fade
    const on = look(chosen), off = look(other);
    group.classList.remove('gl-probe');
    (function step() {
      if (pill.glRun !== anim) return;                       // a newer move has taken over
      const done = anim.playState === 'finished' || anim.playState === 'idle' || !group.isConnected;
      const p = done ? null : at(move, anim.currentTime || 0);
      buttons.forEach(b => {
        if (!p) return paint(b, null);
        const c = b.offsetLeft + b.offsetWidth / 2;
        const under = c > p.l && c < p.r;
        paint(b, under ? on : off, under);
      });
      if (!done) requestAnimationFrame(step);
    })();
  }

  function sync(group, key) {
    if (!group.offsetWidth) return;
    let pill = group.querySelector(':scope>.gl-pill');
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'gl-pill';
      pill.setAttribute('aria-hidden', 'true');
      group.append(pill);
      group.classList.add('gl');
      resize.observe(group);
    }
    const chosen = group.querySelector(CHOSEN);
    if (!chosen) { if (!pill.hidden) pill.hidden = true; last.delete(key); return; }
    const W = group.clientWidth, H = group.clientHeight;
    const to = { l: chosen.offsetLeft, r: chosen.offsetLeft + chosen.offsetWidth, y: chosen.offsetTop, h: chosen.offsetHeight };
    const was = last.get(key);
    const same = was && was.to.l === to.l && was.to.r === to.r && was.to.y === to.y && was.to.h === to.h && was.W === W;
    if (same && pill.glKey === key && !pill.hidden) return;
    const now = performance.now();
    pill.hidden = false;
    pill.glKey = key;
    pill.style.clipPath = clip(to, W, H);
    const fresh = !was || same || calm() || now - tapped > 700;
    const buttons = [...group.querySelectorAll(':scope>button')];
    // A tap in mid-flight carries on from where the pill is at that moment.
    const move = { to, W, H, from: fresh ? null : at(was, now - was.start), start: now,
      lo: Math.min(...buttons.map(b => b.offsetLeft)), hi: Math.max(...buttons.map(b => b.offsetLeft + b.offsetWidth)) };
    last.set(key, same ? was : move);
    const resume = same && was.from && now - was.start < TIME ? was : null;     // redrawn in mid-flight
    const run = resume || (fresh ? null : move);
    pill.getAnimations().forEach(a => a.cancel());
    if (!run) return;
    const frames = [];
    for (let i = 0; i <= 40; i++) frames.push({ clipPath: clip(at(run, TIME * i / 40), W, H) });
    const anim = pill.animate(frames, { duration: TIME, easing: 'linear' });
    anim.currentTime = now - run.start;
    follow(group, pill, anim, run);
  }
  function run() {
    queued = false;
    const seen = {};
    document.querySelectorAll(GROUPS).forEach(group => {
      const name = group.getAttribute('aria-label') || group.className.split(' ')[0];
      seen[name] = (seen[name] || 0) + 1;
      sync(group, name + '#' + seen[name]);
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  const resize = window.ResizeObserver ? new ResizeObserver(queue) : { observe() {} };
  new MutationObserver(queue).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-checked', 'aria-selected', 'aria-pressed', 'hidden'] });
  queue();
})();
