/* Cart and watchlist badges: in the Scheme Details header and on each collection row.
   The cart itself lives in flows.js. In the header, tapping a badge again removes the fund;
   on a collection row, it opens the cart. */
(function () {
  const nameNode = document.getElementById('schemeDetailName');
  if (!nameNode || !window.flows) return;
  const CHIP = '<img src="cart-badge.webp" alt="">';

  const topCart = document.getElementById('schemeTopCart');
  const topWatch = document.getElementById('schemeTopWatch');
  const watched = name => watchlistFunds.some(fund => fund.name === name);

  // Not every scheme is in the watchlist catalogue, so look through all of them.
  // Only the 1Y return is known for the extra ones; the other periods show a dash.
  const asEntry = fund => {
    if (WATCHLIST_CATALOG.includes(fund)) return fund;
    const oneYear = parseFloat(SCHEME_STATS[fund.id]?.oneYear);
    return { ...fund, returns: Number.isFinite(oneYear) ? { '1Y': oneYear } : {} };
  };
  const findScheme = test => { const fund = (window.allSchemes ? allSchemes() : WATCHLIST_CATALOG).find(test); return fund && asEntry(fund); };

  // The page's first load only restores catalogue funds, so restore the rest here.
  try {
    const saved = JSON.parse(localStorage.getItem(WATCHLIST_STORAGE) || 'null');
    if (Array.isArray(saved)) {
      watchlistFunds = saved.map(id => findScheme(fund => fund.id === id)).filter(Boolean);
      renderWatchlist();
    }
  } catch (_) {}

  function syncTop(added) {
    topCart.classList.toggle('on', added);
    topCart.setAttribute('aria-label', added ? 'Remove from cart' : 'Add to cart');
    const on = watched(nameNode.textContent);
    topWatch.classList.toggle('on', on);
    topWatch.setAttribute('aria-pressed', String(on));
    topWatch.setAttribute('aria-label', on ? 'Remove from watchlist' : 'Add to watchlist');
  }
  function toggleWatch() {
    const name = nameNode.textContent;
    const fund = findScheme(item => item.name === name);
    if (!fund) return;
    const index = watchlistFunds.findIndex(item => item.name === name);
    if (index < 0) {
      setWatchlist([...watchlistFunds, fund]);
      successToast('watch', name);
      return;
    }
    const gone = watchlistFunds[index];
    setWatchlist(watchlistFunds.filter(item => item.name !== name));
    successToast('watch', name, { undo: () => {
      if (watched(name)) return;
      const list = [...watchlistFunds];
      list.splice(index, 0, gone);                            // back where it was
      setWatchlist(list);
    } });
  }
  function setWatchlist(list) {
    watchlistFunds = list;
    saveWatchlist();
    renderWatchlist();
    syncTop(flows.inCart(nameNode.textContent));
  }

  function sync() {
    const added = flows.inCart(nameNode.textContent);
    syncTop(added);
    document.querySelectorAll('.cart-chip').forEach(chip => {
      const inCart = flows.inCart(chip.dataset.fund);
      chip.classList.toggle('added', inCart);
      chip.innerHTML = CHIP;
      chip.setAttribute('aria-label', inCart ? chip.dataset.fund + ' is in your cart. View cart' : 'Add ' + chip.dataset.fund + ' to cart');
    });
  }
  function press(fund) {
    if (flows.inCart(fund)) { flows.showCart(); return; }
    flows.addToCart(fund);
    successToast('cart', fund);
  }

  topCart.addEventListener('click', () => {
    const fund = nameNode.textContent;
    if (flows.inCart(fund)) successToast('cart', fund, { undo: flows.removeFromCart(fund) });
    else press(fund);
  });
  topWatch.addEventListener('click', toggleWatch);
  document.addEventListener('click', e => { const chip = e.target.closest('.cart-chip'); if (chip) press(chip.dataset.fund); });
  document.addEventListener('cartchange', sync);
  new MutationObserver(sync).observe(nameNode, { childList: true, characterData: true, subtree: true });
  window.syncCart = sync;
  sync();
})();
