/* Squash-and-stretch for pill switches: a switch animates when its state actually flips, however it was flipped. */
(function () {
  const run = el => {
    el.classList.remove('sq-go'); void el.offsetWidth; el.classList.add('sq-go');
    clearTimeout(el.sqTimer); el.sqTimer = setTimeout(() => el.classList.remove('sq-go'), 520);
  };
  new MutationObserver(list => list.forEach(m => {
    const el = m.target;
    if (m.oldValue !== null && m.oldValue !== el.getAttribute('aria-checked') && el.matches('[role="switch"]')) run(el);
  })).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['aria-checked'], attributeOldValue: true });
})();
