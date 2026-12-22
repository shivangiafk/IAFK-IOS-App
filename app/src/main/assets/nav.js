// Screen history for the dashboard. Every screen the user visits is remembered,
// so both the phone's Back button and the on-screen arrows return to the
// previous one. Replaces the open/close functions defined in index.html.
(function () {
  const byId = id => document.getElementById(id);
  const LAYERS = { search: 'searchPage', profile: 'profilePage', reports: 'reportsPage', breakdown: 'breakdownPage', scheme: 'schemeDetailsPage', investment: 'investmentDetailsPage', orders: 'investmentDetailsPage', collection: 'highReturnPage' };
  const TAB_PAGES = { Explore: 'forYouPage', SIPs: 'sipsPage', Watchlist: 'watchlistPage' };
  const MAX_HISTORY = 40;
  // Funds outside the watchlist catalogue that can have a SIP.
  // The five sample SIPs carry made-up demo figures, not market data.
  const sample = (oneYear, threeYear, nav, aum, risk, xirr, units) => ({ oneYear, threeYear, nav, aum, risk, xirr, units });
  const only3Y = threeYear => ({ oneYear: '—', threeYear });
  const SIP_FUNDS = [
    ['mirae-elss', 'Mirae Asset ELSS Tax Saver Fund Regular Growth', 'ELSS', sample('+14.20%', '+15.85%', '₹52.36', '₹24,180 Cr.', 'Aggressive', '+13.40%', '412.680')],
    ['quant-smallcap', 'Quant Small Cap Fund Regular Plan Growth', 'Small Cap', sample('+18.65%', '+24.10%', '₹268.74', '₹26,450 Cr.', 'Very Aggressive', '+19.75%', '96.315')],
    ['hdfc-defence', 'HDFC Defence Fund Regular Growth', 'Thematic', sample('+11.30%', '+28.45%', '₹24.18', '₹5,720 Cr.', 'Very Aggressive', '+16.20%', '308.410')],
    ['pgim-midcap', 'PGIM India Midcap Opportunities Fund Regular Growth', 'Mid Cap', sample('+9.85%', '+14.60%', '₹71.92', '₹11,260 Cr.', 'Very Aggressive', '+12.10%', '215.904')],
    ['canara-bluechip', 'Canara Robeco Bluechip Equity Fund Regular Growth', 'Large Cap', sample('+10.40%', '+14.95%', '₹68.45', '₹15,890 Cr.', 'Moderate', '+11.65%', '241.770')],
    ['hsbc-midcap', 'HSBC Midcap Fund', 'Mid Cap', sample('—', '+21.16%', '₹58.24', '₹10,860 Cr.', 'Very Aggressive', '+17.84%', '326.418')],
    ['iti-smallcap', 'ITI Small Cap Fund', 'Small Cap', sample('—', '+20.40%', '₹34.18', '₹23,640 Cr.', 'Very Aggressive', '+17.12%', '584.201')],
    ['invesco-large', 'Invesco India Large Cap Fund', 'Large Cap', sample('—', '+15.11%', '₹62.74', '₹1,120 Cr.', 'Moderate', '+12.96%', '248.935')],
    ['whiteoak-midcap', 'WhiteOak Capital Mid Cap Fund', 'Mid Cap', sample('—', '+19.58%', '₹23.46', '₹4,980 Cr.', 'Very Aggressive', '+16.58%', '712.640')],
    // Funds listed on the High return screen.
    ['hr-axis-silver', 'Axis Silver FoF Fund', 'Silver', { oneYear: '+38.14%', threeYear: '+30.22%', nav: '₹17.82', aum: '₹1,640 Cr.', risk: 'Very Aggressive', xirr: '+27.46%', units: '561.168' }],
    ['hr-uti-silver', 'UTI Silver ETF FoF Fund', 'Silver', { oneYear: '+37.82%', threeYear: '+30.36%', nav: '₹19.36', aum: '₹2,280 Cr.', risk: 'Very Aggressive', xirr: '+27.62%', units: '516.529' }],
    ['hr-uti-gold', 'UTI Gold ETF FoF Fund', 'Gold', { oneYear: '+33.47%', threeYear: '+28.83%', nav: '₹26.74', aum: '₹3,410 Cr.', risk: 'Moderate', xirr: '+25.88%', units: '373.972' }],
    ['hr-quantum-gold', 'Quantum Gold ETF FoF Fund', 'Gold', { oneYear: '+33.19%', threeYear: '+28.65%', nav: '₹24.18', aum: '₹980 Cr.', risk: 'Moderate', xirr: '+25.64%', units: '413.564' }],
    ['hr-kotak-global', 'Kotak Global Emerging Market Overseas Equity Active FoF Fund', 'International', { oneYear: '+24.52%', threeYear: '+20.69%', nav: '₹14.92', aum: '₹1,060 Cr.', risk: 'Aggressive', xirr: '+18.72%', units: '670.241' }],
    ['hr-hdfc-transport', 'HDFC Transportation and Logistics Fund', 'Thematic', { oneYear: '+16.08%', threeYear: '+22.14%', nav: '₹21.58', aum: '₹2,740 Cr.', risk: 'Very Aggressive', xirr: '+19.94%', units: '463.392' }],
    ['hr-iti-smallcap', 'ITI Small Cap Fund', 'Small Cap', { oneYear: '+11.63%', threeYear: '+18.89%', nav: '₹33.64', aum: '₹23,640 Cr.', risk: 'Very Aggressive', xirr: '+16.76%', units: '297.265' }]
  ].map(([id, name, type, stats]) => {
    SCHEME_STATS[id] = stats;
    return { id, name, type, category: 'Equity', returns: {} };
  });
  const allFunds = () => [...WATCHLIST_CATALOG, ...SIP_FUNDS];
  window.allSchemes = allFunds;
  const findFund = id => allFunds().find(fund => fund.id === id) || WATCHLIST_CATALOG[0];
  const home = () => ({ type: 'tab', tab: 'Portfolio' });
  let history = [home()];

  const current = () => history[history.length - 1];
  const layerOf = view => view.type === 'tab' ? null : byId(LAYERS[view.type]);
  const tabName = () => [...history].reverse().find(view => view.type === 'tab').tab;
  const tabPage = tab => TAB_PAGES[tab] ? byId(TAB_PAGES[tab]) : document.querySelector('.dashboard-main');
  const scroller = view => {
    if (view.type === 'tab') return tabPage(view.tab);
    if (view.type === 'orders') return byId('investmentOrdersContent');
    return layerOf(view);
  };
  const same = (a, b) => a.type === b.type && a.tab === b.tab && a.id === b.id;

  function rememberScroll() {
    const view = current();
    view.scroll = [scroller(view).scrollTop, document.querySelector('.dashboard').scrollTop];
  }

  // Puts the page into the state for one view, without animating.
  function show(view, fresh) {
    closeWatchlistDialog();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();

    const tab = tabName();
    const button = document.querySelector('.dashboard-nav button[onclick*="\'' + tab + '\'"]');
    if (!button.classList.contains('selected')) {
      document.querySelectorAll('.dashboard-nav button').forEach(item => item.classList.toggle('selected', item === button));
      applyTab(tab);
    }

    const target = layerOf(view);
    new Set(Object.values(LAYERS)).forEach(id => {
      const layer = byId(id);
      motion.settle(layer);
      layer.classList.toggle('active', layer === target);
      layer.setAttribute('aria-hidden', String(layer !== target));
    });
    document.querySelector('.dashboard').classList.toggle('layer-open', Boolean(target));
    const investment = view.type === 'investment' || view.type === 'orders';
    document.querySelector('.dashboard').classList.toggle('investment-detail-open', investment);
    if (investment) {
      if (window.renderHolding) renderHolding(view.id);
      byId('investmentOverviewContent').hidden = view.type === 'orders';
      byId('investmentOrdersContent').hidden = view.type !== 'orders';
    }
    if (view.type === 'scheme') {
      renderSchemeDetails(findFund(view.id));
      // XIRR and redeemable units belong to a SIP, so only a SIP card shows them.
      document.querySelector('#schemeDetailsPage .scheme-extra-metrics').hidden = !view.sip;
    }
    if (view.type === 'collection') renderCollection(view.id);
    if (view.type === 'breakdown' && window.renderBreakdown) renderBreakdown();
    if (view.type === 'search') {
      if (fresh) resetSearch();
      renderFundSearchResults();
    }
    if (view.type === 'tab' && view.tab === 'Watchlist') renderWatchlist();

    const [own, shell] = fresh ? [0, 0] : view.scroll || [0, 0];
    document.querySelector('.device').scrollTop = 0;
    document.querySelector('.dashboard').scrollTop = shell;
    scroller(view).scrollTop = own;
  }

  function resetSearch() {
    byId('fundSearchInput').value = '';
    byId('fundCategoryFilter').value = '';
    byId('fundRiskFilter').value = '';
    byId('fundReturnFilter').value = '3Y';
    byId('fundPositiveOnly').checked = false;
    byId('fundWatchlistOnly').checked = false;
    byId('fundExtraFilters').hidden = true;
    byId('fundFiltersToggle').setAttribute('aria-expanded', 'false');
    renderFundSearchRecents();
  }

  function go(view) {
    const from = current();
    if (same(from, view)) return;
    rememberScroll();
    const rect = motion.origin();
    view.origin = rect;
    const under = layerOf(from);
    history.push(view);
    if (history.length > MAX_HISTORY) history.splice(1, 1);
    show(view, true);

    const target = layerOf(view);
    if (!target) { motion.swap(tabPage(view.tab)); return; }
    if (target === under) { motion.swap(view.type === 'scheme' ? target.querySelector('.scheme-details-body') : scroller(view)); return; }
    // Keep the previous screen visible underneath while the new one grows.
    if (under) under.classList.add('nav-under');
    target.classList.add('nav-entering');
    motion.recede(under || tabPage(tabName()));
    motion.grow(target, rect).then(() => {
      target.classList.remove('nav-entering');
      if (under) under.classList.remove('nav-under');
    });
  }

  function back() {
    if (history.length < 2) return false;
    const leaving = history.pop();
    const view = current();
    const from = layerOf(leaving);
    show(view, false);

    const target = layerOf(view);
    if (from && from === target) { motion.swap(view.type === 'scheme' ? target.querySelector('.scheme-details-body') : scroller(view)); return true; }
    if (from) {
      motion.reveal(target || tabPage(tabName()));
      motion.shrink(from, leaving.origin);
    } else {
      motion.swap(target || tabPage(view.tab));
    }
    return true;
  }

  function reset() {
    history = [home()];
    show(current(), false);
    document.querySelector('.dashboard').scrollTop = 0;
  }

  window.nav = { fundByName: name => allFunds().find(fund => fund.name === name), go, back, reset, depth: () => history.length };

  window.selectTab = (button, tab) => go({ type: 'tab', tab });
  window.openProfilePage = () => go({ type: 'profile' });
  window.openReportsPage = () => go({ type: 'reports' });
  window.openPortfolioBreakdown = () => go({ type: 'breakdown' });
  window.openFundSearch = () => {
    go({ type: 'search' });      // no auto-focus: the keyboard waits until the search box is tapped
  };
  window.openSchemeDetails = (id, from) => go({ type: 'scheme', id, sip: Boolean(from && from.sip) });
  window.openInvestmentDetails = id => go({ type: 'investment', id: typeof id === 'string' ? id : 'axis-bluechip' });
  window.openInvestmentOrders = () => go({ type: 'orders', id: current().id || 'axis-bluechip' });
  ['closeProfilePage', 'closeReportsPage', 'closePortfolioBreakdown', 'closeFundSearch', 'closeSchemeDetails', 'closeInvestmentDetails', 'investmentBack']
    .forEach(name => { window[name] = () => { back(); }; });
  // This menu item was bound to the original function, so point it at the new one.
  document.querySelectorAll('.profile-menu-item')[2].onclick = () => openReportsPage();
})();

/* Bottom menu: the raised bump stretches a little as it slides to the chosen tab */
(function () {
  const nav = document.querySelector('.dashboard-nav');
  if (!nav || !window.MutationObserver) return;
  const tabs = () => Array.from(nav.querySelectorAll('button'));
  let last = tabs().findIndex(b => b.classList.contains('selected'));
  new MutationObserver(() => {
    const now = tabs().findIndex(b => b.classList.contains('selected'));
    if (now < 0 || now === last) return;
    const bump = nav.querySelector('.nav-bump');
    if (bump && last >= 0) {
      nav.style.setProperty('--d', String(Math.abs(now - last)));
      bump.classList.remove('moving'); void bump.offsetWidth; bump.classList.add('moving');
    }
    last = now;
  }).observe(nav, { attributes: true, attributeFilter: ['class'], subtree: true });
})();

/* Bottom menu: the bump slides by transform, so it needs the width of one tab in pixels */
(function () {
  const nav = document.querySelector('.dashboard-nav');
  if (!nav) return;
  const bar = nav.querySelector('.nav-bar') || nav;   // the bump's left is measured against the bar, not the whole nav
  const set = () => { const w = bar.getBoundingClientRect().width; if (w) nav.style.setProperty('--step', (w / 4) + 'px'); };
  set();
  if (window.ResizeObserver) new ResizeObserver(set).observe(bar); else window.addEventListener('resize', set);
})();
