/* Keeps screens opening smoothly on slow phones: pictures are decoded while the app is idle rather than as a page opens. */
(function () {
  const idle = window.requestIdleCallback ? fn => window.requestIdleCallback(fn, { timeout: 2500 }) : fn => setTimeout(fn, 1200);

  // Every picture decodes off the main thread.
  const relax = root => (root.querySelectorAll ? root.querySelectorAll('img:not([decoding])') : []).forEach(img => { img.decoding = 'async'; });
  relax(document);
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    if (n.tagName === 'IMG' && !n.hasAttribute('decoding')) n.decoding = 'async';
    else relax(n);
  }))).observe(document.documentElement, { childList: true, subtree: true });

  // The pictures a scheme page and the main tabs open with, ready before the first tap.
  const ahead = [
    'scheme-icons/flexi-cap.png', 'scheme-icons/mid-cap.png', 'scheme-icons/high-return.png', 'scheme-icons/best-sip-funds.png',
    'scheme-icons/similar-funds.png', 'scheme-icons/key-metrics.png', 'scheme-icons/performance.png', 'scheme-icons/nav.png',
    'scheme-icons/aum.png', 'scheme-icons/risk.png', 'scheme-icons/units.png', 'scheme-icons/xirr.png',
    'back-arrow-gold.webp', 'buy-redeem.webp', 'buy-more-on.webp', 'purchase-buttons-reference.webp'
  ];
  const keep = [];
  window.addEventListener('load', () => idle(function next(deadline) {
    const src = ahead.shift();
    if (!src) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    if (img.decode) img.decode().catch(() => {});
    keep.push(img);
    idle(next);
  }));
})();
