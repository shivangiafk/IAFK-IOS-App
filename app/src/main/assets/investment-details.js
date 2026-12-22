/* Returns are green when positive and red when negative, read from the figure's own sign. */
(function () {
  const card = document.querySelector('.investment-returns-card');
  if (!card) return;
  const sign = t => {
    const m = t.replace(/[\s₹,()%]/g, '').match(/^([+\-−–])?/);
    const s = m && m[1] ? m[1] : '';
    const n = parseFloat(t.replace(/[^0-9.]/g, ''));
    if (s === '-' || s === '−' || s === '–') return n === 0 ? 'zero' : 'neg';
    return n === 0 ? 'zero' : 'pos';
  };
  const paint = () => {
    const rows = [...card.querySelectorAll('strong')];
    rows.forEach(el => {
      const first = el.firstChild ? el.firstChild.textContent : el.textContent;
      el.classList.remove('pos', 'neg', 'zero');
      el.classList.add(sign(first));
    });
    const last = rows[rows.length - 1];
    card.classList.toggle('is-neg', !!last && last.classList.contains('neg'));
  };
  paint();
  new MutationObserver(paint).observe(card, { childList: true, characterData: true, subtree: true });
})();
