/* Runs the opening moment: about 2.8 seconds of logo and sound, then hands over to the sign-in page. */
(function () {
  const splash = document.getElementById('launchSplash');
  if (!splash) return;
  const root = document.documentElement;
  const HOLD = 2800;                       // when the leave begins
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A handful of sparks fly out from behind the logo.
  if (!calm) {
    for (let i = 0; i < 9; i++) {
      const spark = document.createElement('i');
      spark.className = 'lsp-spark';
      const angle = (i / 9) * Math.PI * 2 + .4, reach = 90 + (i % 3) * 38;
      spark.style.setProperty('--x', Math.round(Math.cos(angle) * reach) + 'px');
      spark.style.setProperty('--y', Math.round(Math.sin(angle) * reach * .8) + 'px');
      spark.style.animationDelay = (.95 + (i % 3) * .06) + 's';
      splash.append(spark);
    }
  }
  if (window.sfx) window.sfx('launch');
  let gone = false;
  function leave() {
    if (gone) return; gone = true;
    root.classList.remove('splashing');
    splash.classList.add('leaving');
    setTimeout(() => splash.remove(), 650);
  }
  setTimeout(leave, calm ? 1500 : HOLD);
  splash.addEventListener('click', leave);
})();
