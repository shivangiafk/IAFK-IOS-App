/* Login headline: five tight capital lines of one size, gold for "long-term goals", set beside the hourglass.
   The widest line fills the space, and the block is centred on the hourglass. Numbers are in the artwork's
   390-wide drawing units. */
(function () {
  const g = document.querySelector('.login-headline .headline-lines');
  if (!g) return;
  const LEFT = 16, WIDTH = 180, TOP = 158, BASE = 342, GAP = .38, CAP = .7 * 38;
  const lines = [...g.querySelectorAll(':scope > text, .headline-gold > text')];
  const shine = [...g.querySelectorAll('.headline-shine > text')];
  function fit() {
    const widest = Math.max(...lines.map(t => t.getComputedTextLength()));
    if (!widest) return;
    const k = WIDTH / widest;
    // stretch only as far as needed to reach the hourglass, never enough to look pulled
    const tall = Math.min(1.2, (BASE - TOP) / (CAP * k * (lines.length + GAP * (lines.length - 1))));
    const cap = CAP * k * tall, pitch = cap * (1 + GAP);
    let y = (TOP + BASE - cap - pitch * (lines.length - 1)) / 2 + cap;
    lines.forEach((t, i) => {
      const at = `translate(${LEFT} ${y.toFixed(2)}) scale(${k.toFixed(4)} ${(k * tall).toFixed(4)}) translate(-40 -${t.getAttribute('y')})`;
      t.setAttribute('transform', at);
      const twin = shine[i - (lines.length - shine.length)];
      if (twin) twin.setAttribute('transform', at);
      y += pitch;
    });
  }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  if (document.fonts && document.fonts.load) document.fonts.load('700 38px "Barlow Condensed"').then(fit);
  window.addEventListener('load', fit);
  window.addEventListener('resize', fit);
})();
