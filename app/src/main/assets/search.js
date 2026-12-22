/* Search page: adds category, risk and return to each result row without touching the original search logic. */
(function () {
  const orig = window.renderFundSearchResults || (typeof renderFundSearchResults === 'function' ? renderFundSearchResults : null);
  if (!orig) return;
  // The same 3D gold artwork the Explore tab uses for each kind of fund.
  function art(fund) {
    const type = (fund.type || '').toLowerCase();
    const cap = ['flexi', 'large', 'mid', 'small'].find(size => type.includes(size));
    if (cap) return 'for-you-icons/collections/' + cap + '-cap.png';
    return /gold|silver/.test(type + ' ' + fund.name.toLowerCase()) ? 'scheme-icons/units.png' : 'scheme-icons/similar-funds.png';
  }
  function decorate() {
    const host = document.getElementById('fundSearchResults');
    if (!host) return;
    const period = document.getElementById('fundReturnFilter').value;
    const countEl = document.getElementById('fundSearchResultCount');
    host.querySelectorAll('.fund-search-result').forEach(row => {
      if (row.querySelector('.fsr-meta')) return;
      const name = row.querySelector('.fund-result-name').textContent;
      const fund = WATCHLIST_CATALOG.find(f => f.name === name) || watchlistFunds.find(f => f.name === name);
      if (!fund) return;
      const risk = getFundSearchRisk(fund), ret = getFundSearchReturn(fund, period);
      const badge = document.createElement('img'); badge.className = 'fsr-badge'; badge.alt = ''; badge.src = art(fund);
      row.prepend(badge);
      row.style.setProperty('--n', Math.min(6, [...host.children].indexOf(row)));
      const meta = document.createElement('span'); meta.className = 'fsr-meta';
      [fund.category, risk].filter(Boolean).forEach((t, i) => { const c = document.createElement('em'); c.textContent = t; if (i) c.className = 'risk'; meta.append(c); });
      row.querySelector('.fund-result-name').after(meta);
      if (ret !== null && ret !== undefined) {
        const r = document.createElement('span'); r.className = 'fsr-ret ' + (ret < 0 ? 'neg' : 'pos');
        r.innerHTML = '<b></b><small></small>'; r.querySelector('b').textContent = (ret > 0 ? '+' : '') + Number(ret).toFixed(2) + '%'; r.querySelector('small').textContent = period;
        row.querySelector('.fund-result-chevron').before(r);
      }
    });
    if (countEl && !countEl.textContent) { const n = host.querySelectorAll('.fund-search-result').length; countEl.textContent = n ? n + (n === 1 ? ' fund' : ' funds') : ''; }
  }
  window.renderFundSearchResults = function () { orig.apply(this, arguments); decorate(); };
  const host = document.getElementById('fundSearchResults');
  if (host) new MutationObserver(() => { if (host.querySelector('.fund-search-result:not(:has(.fsr-meta))')) decorate(); }).observe(host, { childList: true });
  const rf = document.getElementById('fundReturnFilter'); if (rf) rf.addEventListener('change', () => setTimeout(decorate, 0));

  // Keyboard behaviour. Typing folds away the banner and browse tiles so results sit right under the box; scrolling the
  // results or pressing search puts the keyboard away; the phone app shrinks the page to sit above the keyboard.
  (function () {
    const page = document.getElementById('searchPage'), input = document.getElementById('fundSearchInput');
    if (!page || !input) return;
    input.setAttribute('enterkeyhint', 'search');
    let resting = 0, fitted = false;
    const typed = () => page.classList.toggle('sr-query', input.value.trim() !== '');
    const top = () => { page.scrollTop = 0; };
    const rest = () => {                              // back to the full page once the box is left empty
      clearTimeout(resting);
      resting = setTimeout(() => { if (document.activeElement !== input && !input.value.trim() && page.scrollTop < 8) page.classList.remove('sr-focus'); }, 260);
    };
    input.addEventListener('focus', () => { clearTimeout(resting); page.classList.add('sr-focus'); top(); });
    input.addEventListener('blur', rest);
    input.addEventListener('input', () => { typed(); top(); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    page.addEventListener('touchmove', e => { if (document.activeElement === input && !e.target.closest('.sr-hero')) input.blur(); }, { passive: true });
    const clear = document.getElementById('fundSearchClear');
    if (clear) clear.addEventListener('click', () => setTimeout(() => { typed(); rest(); }, 0));
    document.getElementById('recentSearchList')?.addEventListener('click', () => setTimeout(() => { typed(); input.blur(); top(); }, 0));
    new MutationObserver(() => {
      const open = page.classList.contains('active');
      if (open === fitted) { if (open) typed(); return; }
      fitted = open;
      if (!open) input.blur();
      page.classList.remove('sr-focus');
      typed();
      window.NativeKeys?.fit(open);
    }).observe(page, { attributes: true, attributeFilter: ['class'] });
  })();

  // Category tiles search for that category.
  document.querySelectorAll('#searchPage .sr-tile').forEach(tile => tile.addEventListener('click', () => {
    const input = document.getElementById('fundSearchInput');
    input.value = tile.dataset.term;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('searchPage').scrollTo({ top: 0, behavior: 'smooth' });
  }));
})();
