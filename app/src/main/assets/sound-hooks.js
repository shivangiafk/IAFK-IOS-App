/* Where the app makes sound as you move around it. The sounds themselves are in sounds.js; screens with their own
   (the keypad, sliders, payments, sign in) keep them, and nothing here plays on top of those. */
(function () {
  const play = name => { if (window.sfx) window.sfx(name); };
  const closest = (event, selector) => event.target.closest ? event.target.closest(selector) : null;

  // Controls that already sound for themselves.
  const OWN = '.ot, .ot-slide, .login-slide, .login-submit, .logout-slide, .ls-knob, .key-confirm, .keypad, .logout-go, [data-silent]';
  const BACK = '.flow-back,.profile-back,.reports-back,.fund-search-back,.investment-back,.hr-back,.scheme-back,[aria-label="Back"],[aria-label^="Back to"]';
  const OPENS = '.collection-item,.tool-item,.pr-tile,.profile-menu-item,.scheme-similar-row,.fund-search-result,.watchlist-row,[class*="sip-row"],[class*="holding-row"],.pf-card';

  document.addEventListener('click', event => {
    if (closest(event, OWN)) return;
    if (closest(event, '.dashboard-nav button')) return play('nav');
    if (closest(event, '[role="switch"]')) return play('toggle');
    if (closest(event, BACK)) return play('back');
    if (closest(event, OPENS)) return play('open');
    if (closest(event, 'button,[role="button"],a')) play('select');
  }, true);

  // The log out question, and the screen that follows it.
  new MutationObserver(list => list.forEach(m => {
    m.addedNodes.forEach(node => { if (node.classList && node.classList.contains('logout-exit')) play('bye'); });
    if (m.type === 'attributes' && m.target.classList && m.target.classList.contains('logout-ask') && !m.target.hidden) play('dialog');
  })).observe(document.body, { childList: true, attributes: true, attributeFilter: ['hidden'], subtree: true });
})();
