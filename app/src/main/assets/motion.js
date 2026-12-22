// Shared transitions: the tapped control grows into the next screen, content
// blurs between states, and going back shrinks the screen to where it came from.
(function () {
  const SPRING = 'cubic-bezier(.22,1,.36,1)';
  const FULL = 'inset(0px 0px 0px 0px round 0px)';
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let tap = null;
  document.addEventListener('pointerdown', event => {
    const control = event.target.closest && event.target.closest('button,[role="button"],a,label');
    tap = control ? { rect: control.getBoundingClientRect(), time: Date.now() } : null;
  }, true);
  // The rectangle of the control that was just tapped, if any.
  const origin = () => tap && Date.now() - tap.time < 900 ? tap.rect : null;

  function play(element, frames, duration, easing = SPRING) {
    if (!element || reduced() || typeof element.animate !== 'function') return Promise.resolve();
    element.getAnimations().forEach(animation => { if (animation.id === 'motion') animation.cancel(); });
    const animation = element.animate(frames, { duration, easing, id: 'motion' });
    return animation.finished.catch(() => {});
  }

  function clipTo(element, rect) {
    const box = element.getBoundingClientRect();
    const px = value => Math.max(0, Math.round(value)) + 'px';
    return 'inset(' + [px(rect.top - box.top), px(box.right - rect.right), px(box.bottom - rect.bottom), px(rect.left - box.left)].join(' ') + ' round 24px)';
  }

  const motion = {
    origin,
    // A screen opening, from the tapped control when there is one.
    grow(element, rect) {
      if (!rect) {
        return play(element, [{ opacity: 0, transform: 'translateY(48px)', filter: 'blur(10px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], 440);
      }
      return play(element, [
        { clipPath: clipTo(element, rect), opacity: .4, filter: 'blur(10px)' },
        { opacity: 1, filter: 'blur(0px)', offset: .6 },
        { clipPath: FULL, opacity: 1, filter: 'blur(0px)' }
      ], 480);
    },
    // A screen closing. It is kept on top until the animation ends.
    shrink(element, rect) {
      element.classList.add('nav-leaving');
      const end = rect
        ? { clipPath: clipTo(element, rect), opacity: 0, filter: 'blur(8px)' }
        : { transform: 'translateY(56px)', opacity: 0, filter: 'blur(8px)' };
      const start = rect ? { clipPath: FULL, opacity: 1, filter: 'blur(0px)' } : { transform: 'none', opacity: 1, filter: 'blur(0px)' };
      const ticket = element.motionTicket = (element.motionTicket || 0) + 1;
      return play(element, [start, end], 340, 'cubic-bezier(.4,0,.2,1)').then(() => {
        if (element.motionTicket === ticket) element.classList.remove('nav-leaving');
      });
    },
    // Stops a closing animation when the same screen is needed again.
    settle(element) {
      element.motionTicket = (element.motionTicket || 0) + 1;
      element.classList.remove('nav-leaving', 'nav-under', 'nav-entering');
      element.getAnimations().forEach(animation => { if (animation.id === 'motion') animation.cancel(); });
    },
    // The screen behind, falling back while another one opens over it.
    recede(element) {
      return play(element, [{ opacity: 1, transform: 'none' }, { opacity: .25, transform: 'scale(.95)' }], 420);
    },
    // The screen behind, coming forward again.
    reveal(element) {
      return play(element, [{ opacity: .35, transform: 'scale(.95)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], 420);
    },
    // New content in the same place.
    swap(element) {
      return play(element, [{ opacity: 0, transform: 'translateY(14px) scale(.985)', filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], 420);
    }
  };
  window.motion = motion;

  // Login, security setup and dashboard changes use the same blur crossfade.
  let ticket = 0;
  const SCREENS = '.verify-screen.active,.credential-screen.active,.login-screen.active,.security-screen.active,.dashboard.active';
  window.runPageTransitionSweep = () => {};
  window.transitionChange = function (update) {
    const current = document.querySelector(SCREENS);
    const mine = ++ticket;
    if (!current || reduced() || typeof current.animate !== 'function') { update(); return; }
    const out = current.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }],
      { duration: 170, easing: 'ease-in', fill: 'forwards' });
    out.finished.then(() => {
      if (mine !== ticket) { out.cancel(); return; }
      update();
      out.cancel();
      const next = document.querySelector(SCREENS);
      if (next) play(next, [{ opacity: 0, transform: 'scale(1.025)' }, { opacity: 1, transform: 'none' }], 380);
    }).catch(() => {});
  };
})();
