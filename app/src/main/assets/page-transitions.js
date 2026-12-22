// Moving around the app: screens slide in from the side they belong to and fade, with no light effects. Replaces the movements in motion.js; nav.js and flows.js call them.
// Only position, scale and opacity animate (no blur), so it stays smooth on phones.
(function () {
  const motion = window.motion;
  if (!motion) return;
  const SPRING = 'cubic-bezier(.22,1,.36,1)';
  // One calm curve and one duration for every screen change: slide in from the side it belongs to, fading as it goes.
  const GLIDE = 'cubic-bezier(.3,0,0,1)';
  const SLIDE = 320;
  const TAB = 260;
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const can = element => element && !calm() && typeof element.animate === 'function';

  function play(element, frames, duration, easing = SPRING) {
    if (!can(element)) return Promise.resolve();
    element.getAnimations().forEach(a => { if (a.id === 'motion') a.cancel(); });
    return element.animate(frames, { duration, easing, id: 'motion' }).finished.catch(() => {});
  }

  const positioned = new WeakMap();
  // The blocks a screen is made of: look inside wrappers until there are a few to bring in.
  function blocks(root) {
    const usable = node => {
      if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(node.tagName)) return false;
      const box = node.getBoundingClientRect();
      if (!box.height || box.top > window.innerHeight) return false;
      let flowing = positioned.get(node);               // a block's position rule never changes, so ask once
      if (flowing === undefined) positioned.set(node, flowing = !/absolute|fixed/.test(getComputedStyle(node).position));
      return flowing;
    };
    let list = [...root.children].filter(usable);
    for (let depth = 0; depth < 4 && list.length < 4; depth++) {
      list = list.flatMap(node => {
        const inside = [...node.children].filter(usable);
        return inside.length && node.getBoundingClientRect().height > 140 ? inside : [node];
      });
    }
    return list.slice(0, 8);
  }

  // Each block rises into place just after the one above it.
  function stagger(root, start = 60) {
    if (!can(root)) return;
    blocks(root).forEach((node, n) => {
      node.getAnimations().forEach(a => { if (a.id === 'rise') a.cancel(); });
      node.animate([{ opacity: 0, translate: '0 24px', scale: .97 }, { opacity: 1, translate: '0 0', scale: 1 }],
        { duration: 480, delay: start + n * 55, easing: SPRING, fill: 'backwards', id: 'rise' });
    });
  }

  // ---- Bottom tabs: the new tab slides in from the side it sits on, led by a streak of gold light.
  const tabIndex = element => element.classList.contains('dashboard-main') ? 2 : ['forYouPage', 'watchlistPage', 'dashboard-main', 'sipsPage'].indexOf(element.id);
  let lastTab = 2;   // Portfolio, where sign in lands
  document.addEventListener('logoutdone', () => { lastTab = 2; });   // the next sign in lands on Portfolio again

  // The screen being left stays for a moment as a still copy, so a tab change is a hand-over and not a cut.
  let shownTab = document.querySelector(".dashboard-main");
  function ghostOf(from, to, direction) {
    if (!from || from === to || !from.parentNode) return;
    const box = to.getBoundingClientRect();
    const ghost = from.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    ghost.hidden = false;
    ghost.classList.remove('active');
    Object.assign(ghost.style, { display: 'block', position: 'fixed', left: box.left + 'px', top: box.top + 'px', width: box.width + 'px',
      height: Math.min(box.height, window.innerHeight - box.top) + 'px', overflow: 'hidden', pointerEvents: 'none', zIndex: '87', margin: '0' });
    to.parentNode.insertBefore(ghost, to);
    ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + -direction * 28 + '%)' }],
      { duration: SLIDE, easing: GLIDE, fill: 'forwards' }).finished.then(() => ghost.remove(), () => ghost.remove());
  }

  // direction: 1 moves forward (new content comes from the right), -1 back; without it the content simply rises.
  motion.swap = function (element, step) {
    if (!can(element)) { shownTab = element; return Promise.resolve(); }
    const index = tabIndex(element);
    if (index >= 0 && index !== lastTab) {
      const direction = index > lastTab ? 1 : -1;
      lastTab = index;
      shownTab = element;
      // Fade-through: the new tab eases in from a short way off to the side it sits on. One light layer, no copy of the old
      // screen, so a phone has nothing heavy to redraw while it moves.
      return play(element, [{ opacity: 0, transform: 'translate3d(' + direction * 22 + 'px,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], TAB, GLIDE);
    }
    if (index >= 0) shownTab = element;
    queueMicrotask(() => stagger(element));   // flows.js fills the page just after asking for this
    if (step) return play(element, [{ opacity: 0, transform: 'translateX(' + step * 28 + '%)' }, { opacity: 1, transform: 'none' }], SLIDE, GLIDE);
    return play(element, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 380);
  };

  // ---- Opening a page.
  // Opening a page: it slides in from the right, fading in.
  motion.grow = function (element) {
    return play(element, [{ opacity: 0, transform: 'translateX(32%)' }, { opacity: 1, transform: 'none' }], SLIDE, GLIDE);
  };

  // ---- Closing a page: it folds back to where it came from, and the screen behind comes forward.
  motion.shrink = function (element) {
    element.classList.add('nav-leaving');
    const ticket = element.motionTicket = (element.motionTicket || 0) + 1;
    return play(element, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(32%)', opacity: 0 }], SLIDE, GLIDE).then(() => {
      if (element.motionTicket === ticket) element.classList.remove('nav-leaving');
    });
  };
  // The screen behind drifts left and dims while a new page slides in over it (the reverse of reveal).
  motion.recede = function (element) {
    return play(element, [{ opacity: 1, transform: 'none' }, { opacity: .4, transform: 'translateX(-12%)' }], SLIDE, GLIDE);
  };
  // The screen behind eases back in from the left while the page above leaves.
  motion.reveal = function (element) {
    return play(element, [{ opacity: .4, transform: 'translateX(-12%)' }, { opacity: 1, transform: 'none' }], SLIDE, GLIDE);
  };

  // ---- All / Upcoming / Paused on the SIPs tab: the list arrives again.
  if (window.flows && window.flows.showSipTab) {
    const showSipTab = window.flows.showSipTab;
    window.flows.showSipTab = function () {
      showSipTab.apply(this, arguments);
      let node = document.querySelector('#sipsPage .sip-tabs');
      let delay = 0;
      while (node && (node = node.nextElementSibling)) {
        if (node.getBoundingClientRect().height) { stagger(node, delay); delay += 80; }
      }
    };
  }

  // Tapping any gold back arrow makes the arrow dart left as the screen leaves.
  document.addEventListener('click', event => {
    const back = event.target.closest && event.target.closest('button');
    if (!back || !back.querySelector(':scope>img[src*="back-arrow-gold"]') || calm()) return;
    back.classList.remove('back-go'); void back.offsetWidth; back.classList.add('back-go');
    setTimeout(() => back.classList.remove('back-go'), 460);
  }, true);

  motion.stagger = stagger;
})();
