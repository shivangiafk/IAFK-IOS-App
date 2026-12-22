// Demo flows: invest, SIP, redeem, cart, calculator, orders, statements, account.
// Everything is sample data kept in localStorage. Nothing is sent anywhere.
(function () {
  const STORE_KEY = 'iafk-demo-data-v1';
  const HOLDING = { name: 'Axis Large Cap Fund Regular Growth', folio: '91074660874', units: 2427.406, nav: 74.52, avgNav: 47.88, invested: 116218, value: 180890, dayGain: 1942, dayPercent: 1.09, xirr: 10.26, years: 6.75 };
  const MIN_INVEST = 500;
  // Where redemption money is paid: the one saved account, also shown under Account details.
  const BANK = { name: 'Sample Bank', number: '•••• 4321' };
  const MIN_SIP = 500;
  const MAX_AMOUNT = 1000000;

  // Sample SIPs the demo starts with. Seeded once; stopping or pausing them sticks.
  const SAMPLE_SIPS = [
    ['mirae-elss', 'Mirae Asset ELSS Tax Saver Fund Regular Growth', 1000, 5],
    ['quant-smallcap', 'Quant Small Cap Fund Regular Plan Growth', 1000, 6],
    ['hdfc-defence', 'HDFC Defence Fund Regular Growth', 500, 6],
    ['pgim-midcap', 'PGIM India Midcap Opportunities Fund Regular Growth', 1000, 7],
    ['canara-bluechip', 'Canara Robeco Bluechip Equity Fund Regular Growth', 1000, 8]
  ].map(([schemeId, fund, amount, day]) => ({ id: 'DEMO-' + schemeId.toUpperCase(), schemeId, fund, amount, day }));

  const data = load();
  function load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (_) {}
    const list = value => Array.isArray(value) ? value : [];
    const sips = saved.seeded ? list(saved.sips) : [...SAMPLE_SIPS.map(sip => ({ ...sip })), ...list(saved.sips)];
    return { cart: list(saved.cart), sips, orders: list(saved.orders), seeded: true };
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (_) {}
    renderSips();
    paintCartBadge();
    document.dispatchEvent(new Event('cartchange'));
  }
  // The header cart icon carries the number of funds waiting in the cart.
  function paintCartBadge() {
    const n = data.cart.length;
    document.querySelectorAll('.section-header-cart').forEach(btn => {
      let b = btn.querySelector('.cart-badge');
      if (!b) { b = document.createElement('span'); b.className = 'cart-badge'; b.setAttribute('aria-hidden', 'true'); btn.appendChild(b); }
      const was = b.textContent;
      b.textContent = n > 99 ? '99+' : String(n);
      b.hidden = n === 0;
      btn.setAttribute('aria-label', n ? 'Cart, ' + n + (n === 1 ? ' fund' : ' funds') : 'Cart');
      if (n && was !== b.textContent) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintCartBadge); else paintCartBadge();

  const money = (value, digits = 0) => (value < 0 ? '−₹' : '₹') + Math.abs(value).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const unitsText = value => value.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const dateText = time => new Date(time).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const newId = () => 'DEMO-' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10);
  // A demo has to be shown again and again: redemptions hold back units only until the app is reopened.
  // They stay listed in Orders.
  const OPENED = Date.now();
  const redeemableUnits = () => Math.max(0, Math.round((HOLDING.units - data.orders.reduce((sum, o) => sum + (o.type === 'Redeem' && o.time >= OPENED ? o.units : 0), 0)) * 1000) / 1000);
  // Funds held besides the main holding: those whose page already shows units (the SIP funds), and anything bought here.
  const numberIn = text => { const value = parseFloat(String(text || '').replace(/[^0-9.]/g, '')); return Number.isFinite(value) ? value : 0; };
  const statsOf = name => {
    const fund = window.nav && nav.fundByName(name);
    return (fund && typeof SCHEME_STATS !== 'undefined' && SCHEME_STATS[fund.id]) || {};
  };
  const navOf = name => {
    const parsed = numberIn(statsOf(name).nav);
    if (parsed > 0) return parsed;
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
    return Math.round((40 + hash % 160) * 100) / 100;
  };
  // What the client holds in a fund: null if nothing. Units already being redeemed since the app opened are held back.
  function position(name) {
    if (name === HOLDING.name) return { name, nav: HOLDING.nav, units: redeemableUnits() };
    const owned = numberIn(statsOf(name).units);
    const price = navOf(name);
    const bought = data.orders.filter(o => o.fund === name && (o.type === 'Invest' || o.type === 'SIP')).reduce((sum, o) => sum + o.amount, 0);
    if (!owned && !bought) return null;
    const sold = data.orders.filter(o => o.fund === name && o.type === 'Redeem' && o.time >= OPENED).reduce((sum, o) => sum + o.units, 0);
    return { name, nav: price, units: Math.max(0, Math.round((owned + bought / price - sold) * 1000) / 1000) };
  }
  // keeps the figure on Investment details in step with the Redeem screen
  const showUnits = () => { const node = document.querySelector('.investment-metric-row.single strong'); if (!node) return; const open = window.heldFundName && window.heldFundName(), other = open && open !== HOLDING.name ? position(open) : null; node.textContent = unitsText(other ? other.units : redeemableUnits()); };

  // Small DOM builder; text always goes in as text, never as HTML.
  function h(tag, props, ...children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key in node) node[key] = value;
      else node.setAttribute(key, value);
    });
    node.append(...children.filter(child => child !== null && child !== undefined && child !== false));
    return node;
  }
  const button = (label, onclick, kind = 'primary') => h('button', { type: 'button', className: 'flow-button ' + kind, onclick }, label);
  const note = text => h('p', { className: 'flow-note' }, text);
  const rows = pairs => h('dl', { className: 'flow-rows' }, ...pairs.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))));
  const card = (...children) => h('section', { className: 'flow-card' }, ...children);
  const empty = text => h('p', { className: 'flow-empty' }, text);
  const field = (label, control) => h('label', { className: 'flow-field' }, h('span', null, label), control);
  const amountInput = value => h('input', { type: 'number', inputMode: 'numeric', min: '0', step: '1', value: value || '', placeholder: 'Enter amount' });
  const errorLine = () => h('p', { className: 'flow-error', role: 'alert' });

  // ---- Page shell with its own back stack ----
  const titleNode = h('h1', { id: 'flowTitle' });
  const body = h('div', { className: 'flow-body' });
  const page = h('div', { id: 'flowPage', className: 'flow', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'flowTitle', hidden: true },
    h('header', { className: 'flow-header' },
      h('button', { type: 'button', className: 'flow-back', 'aria-label': 'Back', onclick: () => back() }, h('img', { src: 'back-arrow-gold.webp', alt: '' })),
      titleNode),
    body);
  document.body.append(page);
  let stack = [];
  let pageOrigin = null;

  function draw(animate = true, step = 0) {
    if (animate) motion.swap(body, step);
    page.querySelectorAll('.rd-sheet').forEach(sheet => sheet.remove());
    const view = stack[stack.length - 1];
    titleNode.textContent = view.title;
    titleNode.dataset.sub = view.sub || '';
    body.replaceChildren(...view.render().filter(Boolean));
    body.scrollTop = 0;
  }
  function open(title, render, sub) {
    if (document.activeElement) document.activeElement.blur();
    const first = page.hidden;
    const origin = motion.origin();
    if (first) pageOrigin = origin;
    stack.push({ title, render, sub });
    motion.settle(page);
    page.hidden = false;
    document.querySelector('.device').inert = true;
    draw(!first, 1);
    if (first) motion.grow(page, origin);
  }
  function close(instant) {
    const wasOpen = !page.hidden;
    stack = [];
    page.hidden = true;
    if (instant === true) motion.settle(page);
    else if (wasOpen) motion.shrink(page, pageOrigin);
    document.querySelector('.device').inert = false;
  }
  function back() {
    if (page.hidden) return false;
    if (closeBankSheet()) return true;
    stack.pop();
    if (stack.length) draw(true, -1); else close();
    return true;
  }

  // Replaces the whole stack, so Back from a receipt never returns to Confirm.
  const notice = (title, text) => { if (window.pushNotice) window.pushNotice(title, text); };
  function done(title, message, details) {
    if (window.sfx) window.sfx('confirm');
    if (window.pushNotice) window.pushNotice(title, typeof message === 'string' ? message : '');
    stack = [];
    open(title, () => [
      h('div', { className: 'flow-success', 'aria-hidden': 'true' }, '✓'),
      h('p', { className: 'flow-lead' }, message),
      card(rows(details)),
      button('View orders', () => { close(); showOrders(); }, 'secondary'),
      button('Done', close)
    ]);
  }

  // The redemption receipt has its own screen; like done(), Back from it never returns to Confirm.
  function redeemed(amount, bank = BANK) {
    notice('Redemption placed', 'Your redemption of ' + money(Math.round(amount * 100) / 100) + ' has been placed.');
    stack = [];
    open('Redemption successful', () => [window.redeemSuccessView({
      amount: Math.round(amount * 100) / 100, account: bank.number.slice(-4),
      onDone: close, onOrders: () => { close(); showOrders(); }
    })]);
    motion.settle(body);      // the screen animates itself; the usual page fade would dim its words
  }

  // Every review is confirmed with the same gold key as One Time and SIP; words picks its lettering.
  function keyToConfirm(label, confirm, words) {
    const key = window.keySlider({ label, words, ready: () => true, begin: () => tick => { if (!page.hidden) confirm(tick); } });
    key.node.classList.add('ready');
    return h('div', { className: 'ot-foot key-confirm' }, key.node);
  }

  function review(pairs, confirmLabel, confirm, words, extra) {
    open('Review', () => [...(pairs ? [card(rows(pairs))] : []), ...(extra ? [extra] : []), h('p', { className: 'cp-risk cp-review' }, 'Mutual Fund investments are subject to market risks. Read all scheme related documents carefully.'), keyToConfirm(confirmLabel, confirm, words)]);
  }

  // ---- Invest and SIP ----
  function addOrder(order) {
    const saved = Object.assign({ id: newId(), time: Date.now(), status: 'Processing' }, order);
    data.orders.unshift(saved);
    return saved;
  }

  // The screen itself is built in payment-success.js.
  function paid(amount, fund, method, sip, folio) {
    notice(sip ? 'SIP registered' : 'Payment successful',
      sip ? 'Your SIP of ' + amount + (fund ? ' in ' + fund : '') + ' is set up' + (sip.phrase ? '. ' + sip.phrase + '.' : '.')
          : amount + (fund ? ' invested in ' + fund : ' paid') + '. Your order is being processed.');
    stack = [];
    open(sip ? 'SIP registered' : 'Payment successful', () => [window.paymentSuccessView({
      amount, fund, method, sip, folio,
      onDone: () => close(),
      onOrders: () => { close(); showOrders(); }
    })]);
  }

  // Sits on top of the payment screen, so Back and Try again return to it with everything as it was.
  // onChange: only where the payment method can be picked, so not from cart checkout.
  function failed(amount, fund, method, onChange) {
    notice('Payment failed', 'Your payment of ' + amount + ' did not go through. No money was taken, so you can try again.');
    open('Payment failed', () => [window.paymentFailedView({
      amount, fund, method, onChange,
      onRetry: back,
      onOrders: () => { close(); showOrders(); }
    })]);
  }

  // Folios: a fund already held keeps its folio; a new one is opened only when asked for (or when the fund is new to the client).
  const folioHash = name => { let n = 0; for (const ch of name) n = (n * 131 + ch.charCodeAt(0)) % 90000000; return String(70000000000 + n * 7 % 29999999999).slice(0, 11); };
  function folioFor(fund) {
    const mine = (window.portfolioHoldings || []).find(x => x.name === fund);
    if (mine) return mine.folio;
    if (fund === HOLDING.name) return HOLDING.folio;
    const prior = data.orders.find(o => o.fund === fund && o.folio);
    if (prior) return prior.folio;
    return position(fund) ? folioHash(fund) : null;
  }
  const newFolio = () => String(Math.floor(10000000000 + Math.random() * 89999999999));
  // A cart item keeps its own choice and its own new-folio number, so what is shown is what is used.
  function cartFolio(item) {
    const existing = folioFor(item.fund);
    if (!item.fresh) item.fresh = newFolio();
    if (item.folioMode !== 'existing' && item.folioMode !== 'new') item.folioMode = existing ? 'existing' : 'new';
    if (item.folioMode === 'existing' && !existing) item.folioMode = 'new';
    return { existing, fresh: item.fresh, mode: item.folioMode, number: item.folioMode === 'existing' ? existing : item.fresh };
  }
  const folioInfo = (fund, item) => item ? cartFolio(item) : { existing: folioFor(fund), fresh: newFolio() };

  // The screen itself is built in onetime.js. cartItem: the cart entry being paid for, if it came from there.
  function invest(fund, cartItem) {
    const folio = folioInfo(fund, cartItem);
    const state = { amount: cartItem ? String(cartItem.amount) : '', folio: cartItem ? folio.mode : undefined };
    open('One-time', () => [window.oneTimeView({
      state, min: MIN_INVEST, max: MAX_AMOUNT, folio,
      onInvest: (amount, method, picked) => {
        const shown = money(amount, Number.isInteger(amount) ? 0 : 2);
        if (window.paymentDeclined(amount)) {
          failed(shown, fund, method);
          return;
        }
        addOrder({ type: 'Invest', fund, amount, folio: picked && picked.number });
        if (cartItem) data.cart = data.cart.filter(item => item.id !== cartItem.id);
        save();
        paid(shown, fund, method, null, picked);
      }
    })], fund);
  }

  // A SIP object gives its next date by its frequency; a bare day of the month works as before.
  const nextSipDate = x => (x && typeof x === 'object' ? window.sipNext(x) : window.nextSipDate(x)).getTime();

  // The same screen as One Time, with a SIP date instead of the NAV date.
  function startSip(fund, min = MIN_SIP, cartItem) {
    const folio = folioInfo(fund, cartItem);
    const state = cartItem
      ? { amount: String(cartItem.amount), day: cartItem.day, freq: cartItem.freq, weekday: cartItem.weekday, month: cartItem.month, folio: folio.mode }
      : { amount: '' };
    open('SIP', () => [window.oneTimeView({
      state, min, max: MAX_AMOUNT, sip: true, folio,
      onInvest: (amount, method, picked, extra) => {
        const shown = money(amount, Number.isInteger(amount) ? 0 : 2);
        if (window.paymentDeclined(amount)) {
          failed(shown, fund, method);
          return;
        }
        const mandate = extra && extra.mandate;
        const plan = { freq: state.freq, day: state.day, weekday: state.weekday, month: state.month };
        const first = dateText(nextSipDate(plan));
        data.sips.push({ id: newId(), fund, amount, ...plan, schemeId: schemeIdFor(fund), folio: picked && picked.number, mandate: mandate ? mandate.bank + ' ' + mandate.acct : undefined });
        addOrder({ type: 'SIP', fund, amount, freq: plan.freq, folio: picked && picked.number });
        if (cartItem) data.cart = data.cart.filter(item => item.id !== cartItem.id);
        save();
        paid(shown, fund, method, { ...plan, first, phrase: window.sipPhrase(plan), per: window.sipFreq(plan).per }, picked);
      }
    })], fund);
  }

  // ---- Invest more in a fund already held ----
  // The two ways to invest use the same coin and stacks as the One time / SIP buttons.
  function investMore(fund) {
    fund = typeof fund === 'string' ? fund : HOLDING.name;
    const choice = (kind, name, text, go) => {
      const well = h('span', { className: 'im-well', 'aria-hidden': 'true' }, h('i', { className: 'im-pic im-pic-' + kind }, ...(kind === 'sip' ? [h('b'), h('b'), h('b')] : [h('b')])));
      const arrow = h('span', { className: 'im-go', 'aria-hidden': 'true' });
      arrow.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      return h('button', { type: 'button', className: 'im-choice', onclick: go },
        well, h('span', { className: 'im-copy' }, h('strong', null, name), h('small', null, text)), arrow);
    };
    open('Invest more', () => [
      h('div', { className: 'im-fund' },
        (window.amcLogoImage && window.amcLogoImage(fund, 'im-logo')) || icon('im-coin', '<path d="M12 5v14M5 12h14"/>'),
        h('span', { className: 'im-fund-copy' }, h('small', null, 'Investing more in'), h('strong', null, fund))),
      h('p', { className: 'im-ask' }, 'How would you like to invest?'),
      choice('once', 'One Time', 'Add a single amount now', () => invest(fund)),
      choice('sip', 'SIP', 'Daily, weekly, monthly, quarterly or annual', () => startSip(fund))
    ]);
  }

  // ---- Redeem ----
  // Bank accounts already registered: redemptions can be credited to any of them.
  const BANKS = [
    { name: 'Sample Bank', number: '•••• 4321', mark: 'SB', isDefault: true },
    { name: 'Bandhan Bank', number: '•••• 3870', mark: 'BB' },
    { name: 'HDFC Bank', number: '•••• 5521', mark: 'HD' },
    { name: 'State Bank of India', number: '•••• 0917', mark: 'SI' }
  ];
  let redeemBank = BANKS[0];
  const CHEVRON = '<path d="M9 5.5 15.5 12 9 18.5"/>';
  const TICK = '<path d="M5 12.5 10 17.5 19 7"/>';

  document.addEventListener('keydown', event => { if (event.key === 'Escape' && closeBankSheet()) event.stopPropagation(); }, true);
  function closeBankSheet() {
    const sheet = page.querySelector('.rd-sheet');
    if (!sheet) return false;
    sheet.classList.remove('on');
    setTimeout(() => sheet.remove(), 220);
    return true;
  }
  function openBankSheet(chosen, onPick) {
    closeBankSheet();
    const list = h('div', { className: 'rd-opts', role: 'radiogroup', 'aria-label': 'Bank account' },
      ...BANKS.map(bank => {
        const row = h('button', { type: 'button', className: 'rd-opt', role: 'radio', 'aria-checked': String(bank === chosen) },
          h('span', { className: 'rd-mark', 'aria-hidden': 'true' }, bank.mark),
          h('span', { className: 'rd-opt-copy' }, h('strong', null, bank.name), h('small', null, 'Savings ' + bank.number)),
          bank.isDefault ? h('em', null, 'Default') : null,
          icon('rd-tick', TICK));
        row.addEventListener('click', () => {
          if (window.sfx) window.sfx('select');
          onPick(bank);
          closeBankSheet();
        });
        return row;
      }));
    const sheet = h('div', { className: 'rd-sheet' },
      h('div', { className: 'rd-scrim', onclick: () => closeBankSheet() }),
      h('div', { className: 'rd-panel', role: 'dialog', 'aria-label': 'Receive money in' },
        h('span', { className: 'rd-grab', 'aria-hidden': 'true' }),
        h('h2', null, 'Receive money in'),
        h('p', null, 'Your registered bank accounts'),
        list));
    page.append(sheet);
    requestAnimationFrame(() => sheet.classList.add('on'));
  }

  function redeem(fund) {
    fund = typeof fund === 'string' ? fund : HOLDING.name;
    const held = () => position(fund) || { name: fund, nav: navOf(fund), units: 0 };
    let typed = '';
    let all = false;
    open('Redeem', () => {
      const { units, nav } = held();
      const value = units * nav;
      const hero = h('section', { className: 'rd-hero' },
        h('div', { className: 'rd-fund' },
          (window.amcLogoImage && window.amcLogoImage(fund, 'rd-logo')) || icon('rd-logo-fallback', '<path d="M12 5v14M5 12h14"/>'),
          h('span', null, h('small', null, 'Redeeming from'), h('strong', null, fund))),
        h('div', { className: 'rd-stats' },
          h('div', null, h('small', null, 'Redeemable units'), h('strong', null, unitsText(units))),
          h('div', { className: 'rd-value' }, h('small', null, 'Approx. value'), h('strong', null, money(value, 2)))));
      if (!units) return [hero, empty('All units already have a redemption in progress.')];
      const input = amountInput(typed);
      input.placeholder = '0';
      const error = errorLine();
      const chips = [[25, '25%'], [50, '50%'], [75, '75%'], [100, 'All units']].map(([pct, label]) =>
        h('button', { type: 'button', className: 'rd-chip', 'data-pct': String(pct), 'aria-pressed': 'false' }, label));
      const sync = () => {
        input.disabled = all;
        if (all) input.value = '';
        input.placeholder = all ? value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0';
        chips.forEach(chip => chip.setAttribute('aria-pressed', String(all && chip.dataset.pct === '100')));
        error.textContent = '';
      };
      chips.forEach(chip => chip.addEventListener('click', () => {
        const pct = Number(chip.dataset.pct);
        if (pct === 100) { all = !all; if (!all) input.value = ''; }
        else { all = false; input.value = String(Math.max(1, Math.floor(value * pct / 100))); }
        if (window.sfx) window.sfx('tap');
        sync();
        chips.forEach(c => { if (!all && c.dataset.pct !== '100') c.setAttribute('aria-pressed', String(Number(c.dataset.pct) === pct && pct !== 100)); });
      }));
      input.addEventListener('input', () => { chips.forEach(c => c.setAttribute('aria-pressed', 'false')); error.textContent = ''; });
      sync();
      const amountBox = h('div', { className: 'rd-amount' },
        h('label', { className: 'rd-amt' }, h('span', { className: 'rd-amt-label' }, 'Amount to redeem'),
          h('span', { className: 'rd-amt-row' }, h('span', { className: 'rd-rupee', 'aria-hidden': 'true' }, '₹'), input)),
        h('div', { className: 'rd-chips' }, ...chips));
      const bankRow = h('button', { type: 'button', className: 'rd-bank', 'aria-haspopup': 'dialog' });
      const paintBank = () => {
        bankRow.replaceChildren(...[
          h('span', { className: 'rd-mark', 'aria-hidden': 'true' }, redeemBank.mark),
          h('span', { className: 'rd-bank-copy' }, h('small', null, 'Money goes to'), h('strong', null, redeemBank.name), h('small', null, redeemBank.number)),
          redeemBank.isDefault ? h('em', null, 'Default') : null,
          icon('rd-chev', CHEVRON)].filter(Boolean));
      };
      paintBank();
      bankRow.addEventListener('click', () => openBankSheet(redeemBank, bank => { redeemBank = bank; paintBank(); }));
      return [hero, amountBox, bankRow, error,
        button('Continue', () => {
          const amount = all ? value : Number(input.value);
          if (!all && (!Number.isFinite(amount) || amount < 100)) { error.textContent = 'Enter at least ' + money(100) + '.'; return; }
          if (amount > value + 0.005) { error.textContent = 'You can redeem up to ' + money(value, 2) + '.'; return; }
          typed = all ? '' : input.value;
          const sold = all ? units : Math.min(units, Math.round(amount / nav * 1000) / 1000);
          const bank = redeemBank;
          review([['Fund', fund], ['Amount (approx.)', money(amount, 2)], ['Units', unitsText(sold)], ['NAV used', money(nav, 2)], ['Credit to', bank.name + ' ' + bank.number]], 'Confirm redemption', knob => {
            const order = addOrder({ type: 'Redeem', fund, amount, units: sold });
            if (order) order.account = bank.number.slice(-4);
            save();
            showUnits();
            window.redeemSweep(knob, () => redeemed(amount, bank));
          }, 'redeem');
        })];
    });
  }

  // ---- Cart ----
  const STEP = 500;
  const icon = (className, paths) => {
    const node = h('span', { className, 'aria-hidden': 'true' });
    node.innerHTML = '<svg viewBox="0 0 24 24">' + paths + '</svg>';
    return node;
  };
  const TRASH = '<path d="M4.5 7h15M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7M6.6 7l.8 11.4c.1.9.8 1.6 1.7 1.6h5.8c.9 0 1.6-.7 1.7-1.6L17.4 7M10.2 11v5M13.8 11v5"/>';
  const CART = '<path d="M3 4h2.2l2.3 10.2a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L20.5 8H6.1"/><circle cx="9.6" cy="19.4" r="1.4"/><circle cx="17" cy="19.4" r="1.4"/>';

  // The empty-cart illustration: the cart picture plus a canvas of light, animated by cart-flow.js.
  function cartArt() {
    const stage = h('div', { className: 'cart-empty-art', 'aria-hidden': 'true' });
    stage.innerHTML = '<canvas class="cart-fx cart-fx-back"></canvas>' +
      '<div class="cart-body"><img class="cart-art-base" src="cart-line.webp" alt="" draggable="false"><img class="cart-art-glow" src="cart-line.webp" alt="" draggable="false"><div class="cart-art-sheen"></div></div>' +
      '<canvas class="cart-fx cart-fx-front"></canvas>';
    requestAnimationFrame(() => window.cartFlow && window.cartFlow(stage, "cartcoin"));
    return stage;
  }

  function showCart() {
    open('Cart', () => {
      const browse = () => { close(); openFundSearch(); };
      if (!data.cart.length) return [h('div', { className: 'cart-empty' },
        cartArt(),
        h('h2', null, 'Your cart is empty'),
        h('p', null, 'Tap Add to cart on any fund and it will wait for you here.'),
        button('Browse funds', browse))];

      const sum = () => data.cart.reduce((all, item) => all + item.amount, 0);
      const total = h('strong', { 'aria-live': 'polite' }, money(sum()));
      const count = data.cart.length;

      const items = data.cart.map(item => {
        const input = h('input', { type: 'number', inputMode: 'numeric', step: '1', value: item.amount, 'aria-label': 'Amount in rupees for ' + item.fund });
        const error = h('p', { className: 'cart-error', role: 'alert' });
        const minus = h('button', { type: 'button', className: 'cart-step', 'aria-label': 'Reduce amount by ' + money(STEP) }, '−');
        const plus = h('button', { type: 'button', className: 'cart-step', 'aria-label': 'Increase amount by ' + money(STEP) }, '+');
        const presets = [1000, 5000, 10000].map(value => h('button', { type: 'button', onclick: () => set(value) }, money(value)));
        function show() {
          input.value = item.amount;
          minus.disabled = item.amount <= MIN_INVEST;
          plus.disabled = item.amount >= MAX_AMOUNT;
          presets.forEach((chip, i) => chip.setAttribute('aria-pressed', String(item.amount === [1000, 5000, 10000][i])));
        }
        function set(amount) {
          item.amount = amount;
          error.textContent = '';
          save();
          show();
          total.textContent = money(sum());
        }
        minus.addEventListener('click', () => set(Math.max(MIN_INVEST, item.amount - STEP)));
        plus.addEventListener('click', () => set(Math.min(MAX_AMOUNT, item.amount + STEP)));
        input.addEventListener('change', () => {
          const amount = Number(input.value);
          if (Number.isInteger(amount) && amount >= MIN_INVEST && amount <= MAX_AMOUNT) { set(amount); return; }
          show();
          error.textContent = 'Enter a whole amount from ' + money(MIN_INVEST) + ' to ' + money(MAX_AMOUNT) + '.';
        });
        show();
        // Folio: every fund needs one before it can be paid for. Held funds start on their existing folio.
        const info = cartFolio(item);
        const pickBtn = (mode, title, sub, disabled) => {
          const b = h('button', { type: 'button', className: 'cart-fcard', onclick: () => {
            if (b.disabled) return;
            item.folioMode = mode; save(); paintFolio(); if (window.sfx) window.sfx('tap'); if (navigator.vibrate) navigator.vibrate(8);
          } }, h('i', { className: 'cart-fradio' }), h('span', null, h('strong', null, title), h('small', null, sub)));
          b.dataset.mode = mode;
          if (disabled) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
          return b;
        };
        const fcards = [pickBtn('existing', 'Existing', info.existing || 'None held yet', !info.existing), pickBtn('new', 'New', 'Created on order', false)];
        const folioPick = h('div', { className: 'cart-folio', role: 'group', 'aria-label': 'Folio for ' + item.fund }, h('p', null, 'Folio'), h('div', { className: 'cart-fcards' }, ...fcards));
        function paintFolio() { fcards.forEach(b => { const on = b.dataset.mode === item.folioMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }
        paintFolio();
        const remove = h('button', { type: 'button', className: 'cart-remove', 'aria-label': 'Remove ' + item.fund, onclick: () => {
          data.cart = data.cart.filter(other => other.id !== item.id);
          save();
          const top = body.scrollTop;
          draw(false);
          body.scrollTop = top;
        } }, icon('cart-glyph', TRASH));
        // One time or SIP: a SIP also needs its frequency and date.
        const isSip = item.mode === 'sip';
        const redraw = () => { save(); const top = body.scrollTop; draw(false); body.scrollTop = top; };
        const modeBtn = (m, text) => { const b = h('button', { type: 'button', className: 'cart-mbtn' + ((m === 'sip') === isSip ? ' on' : ''), onclick: () => { if ((m === 'sip') === isSip) return; item.mode = m; redraw(); } }, text); b.setAttribute('aria-pressed', String((m === 'sip') === isSip)); return b; };
        const modeRow = h('div', { className: 'cart-mode', role: 'group', 'aria-label': 'How to invest in ' + item.fund }, modeBtn('onetime', 'One time'), modeBtn('sip', 'SIP'));
        let sipRow = null;
        if (isSip) {
          if (!item.freq) item.freq = 'monthly';
          if (item.day == null) item.day = 5;
          if (item.weekday == null) item.weekday = 1;
          if (item.month == null) item.month = 0;
          const freqChips = window.SIP_FREQS.map(fr => { const b = h('button', { type: 'button', className: 'cart-fchip' + (item.freq === fr.id ? ' on' : ''), onclick: () => { item.freq = fr.id; redraw(); } }, fr.label); b.setAttribute('aria-pressed', String(item.freq === fr.id)); return b; });
          const pickSelect = (label, options, value, set) => {
            const s = h('select', { className: 'cart-select', 'aria-label': label }, ...options.map(([v, t]) => { const o = h('option', { value: String(v) }, t); if (v === value) o.selected = true; return o; }));
            s.addEventListener('change', () => { set(Number(s.value)); redraw(); });
            return s;
          };
          const days = Array.from({ length: 28 }, (_, i) => [i + 1, String(i + 1)]);
          const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          let datePick;
          if (item.freq === 'daily') datePick = h('p', { className: 'cart-when' }, 'Every market day');
          else if (item.freq === 'weekly') datePick = h('div', { className: 'cart-wds', role: 'group', 'aria-label': 'Weekday' }, ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((t, i) => { const b = h('button', { type: 'button', className: 'cart-wd' + (item.weekday === i + 1 ? ' on' : ''), onclick: () => { item.weekday = i + 1; redraw(); } }, t); b.setAttribute('aria-pressed', String(item.weekday === i + 1)); return b; }));
          else if (item.freq === 'annual') datePick = h('div', { className: 'cart-dates' }, pickSelect('Month', MONTHS.map((t, i) => [i, t]), item.month, v => { item.month = v; }), pickSelect('Day', days, item.day, v => { item.day = v; }));
          else datePick = h('div', { className: 'cart-dates' }, h('span', null, item.freq === 'quarterly' ? 'Every 3 months on' : 'Every month on'), pickSelect('Day of month', days, item.day, v => { item.day = v; }));
          sipRow = h('div', { className: 'cart-sip' },
            h('p', { className: 'cart-sip-label' }, 'SIP frequency'),
            h('div', { className: 'cart-fchips', role: 'group', 'aria-label': 'SIP frequency' }, ...freqChips),
            datePick,
            h('p', { className: 'cart-first' }, 'First instalment: ' + dateText(nextSipDate(item))));
        }
        return h('li', { className: 'cart-item' },
          h('div', { className: 'cart-fund' },
            (window.amcLogoImage && window.amcLogoImage(item.fund, 'cart-logo')) || h('img', { src: 'wl-fund-icon.svg', alt: '' }),
            h('div', null, h('h2', null, item.fund), h('p', null, isSip ? 'SIP · ' + window.sipFreq(item).label : 'One time investment')),
            remove),
          modeRow,
          h('div', { className: 'cart-amount' }, minus, h('label', null, h('span', { 'aria-hidden': 'true' }, '₹'), input), plus),
          h('div', { className: 'cart-presets' }, ...presets),
          ...(sipRow ? [sipRow] : []),
          folioPick,
          error);
      });

      return [h('div', { className: 'cart-view' },
        h('ul', { className: 'cart-list' }, ...items),
        h('button', { type: 'button', className: 'cart-more', onclick: browse }, '+ Add more funds'),
        h('div', { className: 'cart-summary' },
          h('div', { className: 'cart-total' },
            h('span', null, 'Total investment', h('small', null, count + (count === 1 ? ' fund' : ' funds'))),
            total),
          button('Checkout', () => {
            const amount = sum();
            const method = window.payMethod();
            const what = count === 1 ? data.cart[0].fund : count + ' funds';
            const picks = data.cart.map(item => ({ item, folio: cartFolio(item) }));
            const sipCount = picks.filter(p => p.item.mode === 'sip').length;
            if (picks.some(p => !p.folio.number)) { toast('Choose a folio for every fund'); return; }
            const fundRows = picks.map((p, i) => {
              const logo = (window.amcLogoImage && window.amcLogoImage(p.item.fund, 'rv-logo')) || h('img', { className: 'rv-logo', src: 'wl-fund-icon.svg', alt: '' });
              const fresh = p.folio.mode === 'new';
              return h('li', { className: 'rv-fund', style: '--n:' + i },
                logo,
                h('div', { className: 'rv-copy' }, h('strong', null, p.item.fund),
                  h('span', { className: 'rv-plan' + (p.item.mode === 'sip' ? ' is-sip' : '') }, p.item.mode === 'sip' ? 'SIP · ' + window.sipPhrase(p.item) : 'One time'),
                  h('span', { className: 'rv-badge' + (fresh ? ' is-new' : '') }, h('b', null, fresh ? 'New folio' : 'Existing folio'), h('i', null, p.folio.number))),
                h('em', { className: 'rv-amt' }, money(p.item.amount) + (p.item.mode === 'sip' ? ' ' + window.sipFreq(p.item).per : '')));
            });
            const folioList = h('div', { className: 'rv' },
              h('section', { className: 'rv-hero' },
                h('span', { className: 'rv-eyebrow' }, 'Total investment'),
                h('strong', { className: 'rv-total' }, money(amount)),
                h('div', { className: 'rv-meta' },
                  h('span', null, count + (count === 1 ? ' fund' : ' funds')),
                  ...(sipCount ? [] : [h('span', null, 'One time')]),
                  ...(sipCount ? [h('span', null, sipCount === count ? (sipCount === 1 ? 'SIP' : sipCount + ' SIPs') : (count - sipCount) + ' one time · ' + sipCount + ' SIP')] : []))),
              h('h2', { className: 'rv-group' }, 'Your funds'),
              h('ul', { className: 'rv-list' }, ...fundRows));
            review(null, 'Confirm order', knob => {
              if (window.paymentDeclined(amount)) { window.paymentFailSweep(knob, () => failed(money(amount), what, method)); return; }
              window.paymentSweep(knob, () => {
                picks.forEach(p => {
                  const it = p.item;
                  if (it.mode === 'sip') {
                    const plan = { freq: it.freq || 'monthly', day: it.day || 5, weekday: it.weekday, month: it.month };
                    data.sips.push({ id: newId(), fund: it.fund, amount: it.amount, ...plan, schemeId: schemeIdFor(it.fund), folio: p.folio.number });
                    addOrder({ type: 'SIP', fund: it.fund, amount: it.amount, freq: plan.freq, folio: p.folio.number });
                  } else addOrder({ type: 'Invest', fund: it.fund, amount: it.amount, folio: p.folio.number });
                });
                const only = picks.length === 1 && picks[0].item.mode === 'sip' ? picks[0].item : null;
                const sipInfo = only ? { freq: only.freq, day: only.day, weekday: only.weekday, month: only.month, first: dateText(nextSipDate(only)), phrase: window.sipPhrase(only), per: window.sipFreq(only).per } : null;
                data.cart = [];
                save();
                paid(money(amount), what, method, sipInfo, null);
              });
            }, 'invest', folioList);
          })))];
    });
  }

  // ---- SIP calculator ----
  // The screen itself is built in sipcalc.js.
  function showCalculator() {
    open('SIP calculator', () => [window.sipCalculator()]);
  }
  function showSwp() {
    open('SWP calculator', () => [window.swpCalculator()]);
  }
  function showStp() {
    open('STP calculator', () => [window.stpCalculator()]);
  }

  // ---- Orders and statements ----
  const history = () => Array.from(document.querySelectorAll('.investment-transaction'), item => ({
    type: item.querySelector('strong').textContent,
    amount: item.querySelector('b').textContent,
    date: item.querySelector('time').textContent,
    time: item.querySelector('time').dateTime,
    detail: item.querySelector('span').textContent
  }));

  function showOrders() {
    open('Orders', () => [window.ordersView({
      sips: data.sips, orders: data.orders, history: history(), holding: HOLDING,
      money, dateText, nextDate: nextSipDate,
      onToggle: sip => { sip.paused = !sip.paused; save(); draw(false); },
      onStop: stopSip
    })]);
  }


  function holdingsStatement() {
    const all = (window.portfolioHoldings && window.portfolioHoldings.length ? window.portfolioHoldings : [HOLDING]);
    open('Holdings statement', () => all.map(h => {
      const units = h.name === HOLDING.name ? HOLDING.units : h.units, nav = h.nav;
      const value = units * nav;
      return card(rows([['Fund', h.name], ['Folio', h.folio], ['Units', unitsText(units)], ['NAV', money(nav, 2)],
        ['Invested', money(h.invested)], ['Current value', money(value, 2)], ['Gain', money(value - h.invested, 2)]]));
    }));
  }

  function capitalGains() {
    const sales = history().filter(t => t.type === 'Redeemed').map(t => {
      const [units, nav] = t.detail.split('/').map(part => parseFloat(part.replace(/[^0-9.]/g, '')));
      return { date: t.date, units, nav, gain: units * (nav - HOLDING.avgNav) };
    });
    open('Capital gains', () => [
      ...sales.map(s => card(rows([['Redeemed on', s.date], ['Units', unitsText(s.units)], ['Sale NAV', money(s.nav, 2)], ['Gain or loss', money(s.gain, 2)]]))),
      card(rows([['Net gain or loss', money(sales.reduce((sum, s) => sum + s.gain, 0), 2)]])),
      note('Worked out against the average NAV of ' + money(HOLDING.avgNav, 2) + '.')
    ]);
  }

  function elssStatement() {
    const found = data.orders.filter(o => o.type !== 'Redeem' && /ELSS/i.test(o.fund));
    open('ELSS statement', () => [
      ...(found.length ? found.map(o => card(rows([['Fund', o.fund], ['Date', dateText(o.time)], ['Amount', money(o.amount)], ['Status', o.status]])))
        : [empty('There are no ELSS (tax saving) investments in your portfolio.')])
    ]);
  }

  // ---- Profile ----
  const ACCOUNT_ICONS = {
    mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    pan: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2"/><path d="M6 15.5c.6-2 4.4-2 5 0M14 10h4M14 14h4"/>',
    kyc: '<path d="M12 3 4.5 6v5.5c0 4.500 3 7.800 7.500 9.500 4.500-1.700 7.500-5 7.500-9.500V6z"/><path d="m8.500 12 2.500 2.500 4.500-4.500"/>'
  };

  function accountDetails() {
    open('Account details', () => {
      const name = document.querySelector('.profile-name').textContent.trim();
      const initials = name.split(/\s+/).map(word => word[0]).join('').slice(0, 2);
      const row = (icon, label, value) => {
        const badge = h('span', { className: 'ac-icon' });
        badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ACCOUNT_ICONS[icon] + '</svg>';
        return h('div', { className: 'ac-row' }, badge, h('dl', null, h('dt', null, label), h('dd', null, value)));
      };
      const group = (title, ...children) => [h('h2', null, title), h('div', { className: 'ac-group' }, ...children)];
      return [h('div', { className: 'ac' },
        h('div', { className: 'pf-aura ac-aura' }, h('div', { className: 'ac-hero' },
          h('span', { className: 'ac-avatar' }, h('b', null, initials)),
          h('div', { className: 'ac-who' }, h('span', null, 'Name'), h('strong', null, name)),
          h('img', { src: 'profile-verified-gold.webp', alt: '' }))),
        ...group('Contact', row('mobile', 'Mobile', '+91 ••••• ••210'), row('email', 'Email', 'sample.investor@example.com')),
        ...group('Identity', row('pan', 'PAN', '•••••1234•'), row('kyc', 'KYC status', 'Verified')),
        h('h2', null, 'Bank account'),
        h('div', { className: 'ac-bank' },
          h('span', { className: 'ac-chip' }),
          h('strong', null, BANK.number),
          h('span', { className: 'ac-bank-name' }, BANK.name)))];
    });
  }

  // Switching the lock asks Android to verify the new one first, so a lock that does not work is never saved.
  function useLock(mode) {
    if (mode === savedChoice) return;
    const apply = used => {
      savedChoice = used; enabled = true; saveChoice(used);
      toast(used === 'biometric' ? 'App lock is now fingerprint or face.' : 'App lock is now your phone screen lock.');
      if (!page.hidden && page.querySelector('.lock-choice')) draw(false);
    };
    // Without the Android bridge (browser preview) there is nothing to verify.
    if (!authenticateWithAndroid(mode, false, apply)) apply(mode);
  }
  const lockChoice = (mode, label, detail) => h('button', { type: 'button', className: 'lock-option', role: 'radio', 'aria-checked': String(savedChoice === mode), onclick: () => useLock(mode) },
    h('span', null, h('strong', null, label), h('small', null, detail)), h('i', { 'aria-hidden': 'true' }));

  function securityOptions() {
    open('Password & security', () => [
      h('p', { className: 'flow-lead' }, 'This app signs you in with an OTP, so there is no password to change.'),
      h('div', { className: 'lock-choice', role: 'radiogroup', 'aria-label': 'App lock' },
        h('h2', null, 'App lock'),
        lockChoice('biometric', 'Fingerprint or face', 'Unlock with your fingerprint or face'),
        lockChoice('device', 'Device screen lock', 'Unlock with your phone PIN, pattern or password')),
      note('You will be asked to verify before the lock changes. Resetting logs you out and sets it up again at your next sign in.'),
      button('Reset app lock', () => { close(); clearChoice(); savedChoice = ''; enabled = false; logOut(); }, 'secondary')
    ]);
  }

  // ---- Settings: sound, vibration and display preferences, kept on this phone ----
  function settings() {
    const P = window.prefs;
    const toggle = (key, label, detail) => {
      const row = h('button', { type: 'button', className: 'st-row', role: 'switch', 'aria-checked': String(!!P.get(key)), 'aria-label': label },
        h('span', { className: 'st-copy' }, h('strong', null, label), h('small', null, detail)), h('i', { className: 'st-switch', 'aria-hidden': 'true' }));
      row.addEventListener('click', () => {
        const next = !P.get(key);
        if (key === 'notify' && next && window.askNotifications) { window.askNotifications().then(ok => { P.set(key, ok); row.setAttribute('aria-checked', String(ok)); }); return; }
        P.set(key, next);
        row.setAttribute('aria-checked', String(!!P.get(key)));
        if (key === 'sound' && P.get(key) && window.sfx) window.sfx('select');
        if (key === 'haptics' && P.get(key) && navigator.vibrate) navigator.vibrate(18);
      });
      return row;
    };
    const volume = () => {
      const wrap = h('div', { className: 'st-pick' }, h('span', { className: 'st-copy' }, h('strong', null, 'Sound volume'), h('small', null, 'How loud the effects play')));
      const row = h('div', { className: 'st-pick-row', role: 'radiogroup', 'aria-label': 'Sound volume' });
      [['soft', 'Soft'], ['normal', 'Normal'], ['loud', 'Loud']].forEach(([value, label]) => {
        const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(P.get('volume') === value) }, label);
        b.addEventListener('click', () => {
          P.set('volume', value);
          row.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
          if (window.sfx) window.sfx('confirm');
        });
        row.append(b);
      });
      wrap.append(row);
      return wrap;
    };
    // Dark or light: the whole app changes the moment one is tapped
    const appearance = () => {
      const wrap = h('div', { className: 'st-pick' }, h('span', { className: 'st-copy' }, h('strong', null, 'Appearance'), h('small', null, 'Black or white background across the app')));
      const row = h('div', { className: 'st-pick-row', style: 'grid-template-columns:repeat(2,1fr)', role: 'radiogroup', 'aria-label': 'Appearance' });
      [[false, 'Dark'], [true, 'Light']].forEach(([value, label]) => {
        const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(!!P.get('light') === value) }, label);
        b.addEventListener('click', () => {
          P.set('light', value);
          row.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
          if (window.sfx) window.sfx('confirm');
        });
        row.append(b);
      });
      wrap.append(row);
      return wrap;
    };
    open('Settings', () => [
      h('section', { className: 'st-group' }, h('h2', null, 'Sound & touch'),
        toggle('notify', 'Notifications', 'A heads-up when an order or SIP goes through'),
        toggle('sound', 'Sound effects', 'Taps, sliders and order confirmations'),
        volume(),
        toggle('haptics', 'Vibration', 'A small buzz on sliders and keys')),
      h('section', { className: 'st-group' }, h('h2', null, 'Display'),
        appearance(),
        toggle('calm', 'Reduce animations', 'Calmer screens that save battery'),
        toggle('hide', 'Hide balances', 'Blur your amounts on the Portfolio tab')),
      h('div', { className: 'st-foot' }, button('Restore defaults', () => { P.reset(); draw(false); }, 'secondary')),
      note('Saved on this phone only.')
    ]);
  }

  // ---- Risk profile: how much ups and downs the person is comfortable with ----
  function riskProfile() {
    const R = window.riskProfile;
    open('Risk profile', () => [
      h('p', { className: 'flow-lead' }, 'Pick the level that matches how you feel about ups and downs. Every scheme shows its own level so you can compare.'),
      h('div', { className: 'rk-list', role: 'radiogroup', 'aria-label': 'Risk profile' },
        ...R.levels.map((level, index) => {
          const row = h('button', { type: 'button', className: 'rk-card', role: 'radio', 'data-risk': level.id, 'aria-checked': String(R.get() === level.name) },
            h('span', { className: 'rk-meter', 'aria-hidden': 'true' }, ...[0, 1, 2, 3].map(i => h('i', { className: i <= index ? 'on' : '' }))),
            h('span', { className: 'st-copy' }, h('strong', null, level.name), h('small', null, level.blurb)),
            h('i', { className: 'rk-tick', 'aria-hidden': 'true' }));
          row.addEventListener('click', () => {
            R.set(level.name);
            row.parentNode.querySelectorAll('.rk-card').forEach(x => x.setAttribute('aria-checked', String(x === row)));
            if (window.sfx) window.sfx('select');
            if (navigator.vibrate) navigator.vibrate(14);
          });
          return row;
        })),
      note('Saved on this phone only. It is a guide, not advice.')
    ]);
  }

  function importFunds() {
    open('Import funds', () => [
      h('p', { className: 'flow-lead' }, 'Bring funds held elsewhere into one portfolio.'),
      note('Importing is not available yet.')
    ]);
  }

  // ---- Portfolio view controls ----
  const signed = value => (value >= 0 ? '+' : '') + money(value);
  const percent = value => (value >= 0 ? '+' : '') + value.toFixed(2) + '%';
  const gain = HOLDING.value - HOLDING.invested;
  const FUND_VIEWS = [
    ['Current (Invested)', money(HOLDING.value), '(' + money(HOLDING.invested) + ')'],
    ['Total returns (%)', signed(gain), '(' + percent(gain / HOLDING.invested * 100) + ')'],
    ['1D returns (%)', signed(HOLDING.dayGain), '(' + percent(HOLDING.dayPercent) + ')']
  ];
  let fundView = 0;
  function setFundView(index) {
    fundView = index;
    const [label, main, sub] = FUND_VIEWS[index];
    document.getElementById('pfViewLabel').textContent = label;
    document.getElementById('pfMain').textContent = main;
    document.getElementById('pfSub').textContent = sub;
  }

  function viewOptions() {
    open('Holding view', () => [
      note('Choose what your holding shows on the Portfolio tab.'),
      ...FUND_VIEWS.map(([label], index) => button((index === fundView ? '✓ ' : '') + label,
        () => { setFundView(index); close(); }, index === fundView ? 'primary' : 'secondary'))
    ]);
  }

  let showCagr = false;
  function toggleReturnMetric() {
    showCagr = !showCagr;
    const cagr = (Math.pow(HOLDING.value / HOLDING.invested, 1 / HOLDING.years) - 1) * 100;
    document.getElementById('metricSelect').firstChild.textContent = showCagr ? 'CAGR ' : 'XIRR (Active) ';
    document.getElementById('metricValue').textContent = (showCagr ? cagr : HOLDING.xirr).toFixed(2) + '%';
  }

  // ---- SIPs tab: a timeline of the SIPs in this demo ----
  const SIP_SORTS = [['due', 'Due date'], ['amount', 'Amount'], ['name', 'Fund name']];
  let sipTab = 'all';
  let sipSort = 'due';

  const schemeIdFor = name => {
    const fund = window.nav && nav.fundByName(name);
    return fund ? fund.id : null;
  };

  function sipRow(sip) {
    const due = new Date(nextSipDate(sip));
    return h('div', { className: 'sip-item' + (sip.paused ? ' paused' : '') },
      h('span', { className: 'sip-date' },
        h('strong', null, sip.paused ? '—' : String(due.getDate()).padStart(2, '0')),
        h('small', null, sip.paused ? 'Paused' : due.toLocaleDateString('en-IN', { month: 'short' }))),
      h('span', { className: 'sip-dot', 'aria-hidden': 'true' }),
      h('button', { type: 'button', className: 'sip-card', onclick: () => { const id = sip.schemeId || schemeIdFor(sip.fund); if (id) openSchemeDetails(id, { sip: true }); else showOrders(); } },
        h('span', { className: 'sip-card-copy' }, h('strong', null, sip.fund), h('span', null, money(sip.amount) + ' · ' + window.sipFreq(sip).label))));
  }

  function renderSips() {
    const active = data.sips.filter(sip => !sip.paused);
    const monthly = Math.round(active.reduce((sum, sip) => sum + window.sipMonthly(sip), 0));
    document.querySelector('.monthly-total').textContent = money(monthly);
    document.getElementById('sipActiveCount').textContent = String(active.length);
    document.getElementById('sipNextDate').textContent = active.length
      ? new Date(Math.min(...active.map(sip => nextSipDate(sip)))).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—';
    document.getElementById('sipYearly').textContent = money(monthly * 12);
    const paused = data.sips.filter(sip => sip.paused);
    const [title, list] = sipTab === 'paused' ? ['Paused SIPs', paused]
      : sipTab === 'upcoming' ? ['Upcoming SIPs', active]
      : paused.length ? ['All SIPs', data.sips] : ['Active SIPs', active];
    const compare = {
      due: (a, b) => Boolean(a.paused) - Boolean(b.paused) || nextSipDate(a) - nextSipDate(b),
      amount: (a, b) => b.amount - a.amount,
      name: (a, b) => a.fund.localeCompare(b.fund)
    }[sipSort];
    document.getElementById('sipCount').textContent = title + ' (' + list.length + ')';
    document.getElementById('sipSortLabel').textContent = 'Sort by: ' + SIP_SORTS.find(([key]) => key === sipSort)[1];
    const nothing = sipTab === 'paused'
      ? [window.pausedArt(), h('p', { className: 'sip-paused-text' }, 'No paused SIPs. You can pause one from Orders.'), button('Open Orders', () => showOrders(), 'secondary')]
      : [empty('No SIPs here yet.'), button('Find a fund', () => openFundSearch(), 'secondary')];
    document.getElementById('sipTimeline').replaceChildren(...(list.length ? [...list].sort(compare).map(sipRow) : nothing));
    document.querySelectorAll('.sip-tab').forEach(node => {
      const on = node.dataset.sipTab === sipTab;
      node.classList.toggle('selected', on);
      node.setAttribute('aria-pressed', String(on));
    });
  }
  renderSips();

  function showSipTab(tab) { sipTab = tab; renderSips(); }
  function sipSortOptions() {
    open('Sort SIPs', () => SIP_SORTS.map(([key, label]) => button((key === sipSort ? '✓ ' : '') + label,
      () => { sipSort = key; renderSips(); close(); }, key === sipSort ? 'primary' : 'secondary')));
  }

  const stopSip = sip => open('Stop SIP', () => [
    card(rows([['Fund', sip.fund], [window.sipFreq(sip).label, money(sip.amount)]])),
    button('Confirm stop', () => { data.sips = data.sips.filter(other => other.id !== sip.id); save(); back(); }),
    button('Keep SIP', () => back(), 'secondary')
  ]);

  // ---- Entry points used by the page ----
  const schemeName = () => document.getElementById('schemeDetailName').textContent;
  // The same test the buttons use to decide what they read, so a tap always does what the button says.
  const isHeld = name => name === HOLDING.name
    || (window.portfolioHoldings || []).some(item => item.name === name)
    || data.sips.some(sip => sip.fund === name)
    || data.orders.some(order => order.fund === name && (order.type === 'Invest' || order.type === 'SIP'));
  const select = window.selectSchemeAction;
  window.selectSchemeAction = action => {
    // a fund already held offers Redeem (left) and Invest more (right)
    if (isHeld(schemeName())) { if (action === 'oneTime') redeem(schemeName()); else investMore(schemeName()); return; }
    select(action);
    if (action === 'oneTime') invest(schemeName()); else startSip(schemeName());
  };
  window.flows = {
    holding: () => ({ xirr: '+' + HOLDING.xirr.toFixed(2) + '%', units: unitsText(redeemableUnits()) }),
    resetViews: () => { setFundView(0); if (showCagr) toggleReturnMetric(); sipTab = 'all'; sipSort = 'due'; renderSips(); },
    inCart: fund => data.cart.some(item => item.fund === fund),
    addToCart: fund => { data.cart.push({ id: newId(), fund, amount: MIN_INVEST }); save(); notice('Added to cart', (typeof fund === 'string' ? fund : 'Your fund') + ' is in your cart, ready to invest.'); },
    // Returns a function that puts the fund back, amount and all.
    removeFromCart: fund => {
      const gone = data.cart.filter(item => item.fund === fund);
      data.cart = data.cart.filter(item => item.fund !== fund);
      save();
      return () => { if (!data.cart.some(item => item.fund === fund)) data.cart.push(...gone); save(); };
    },
    back, close, redeem, startSip, oneTime: invest, viewOptions, toggleReturnMetric, sipSortOptions, showSipTab, showCart, showCalculator, showOrders,
    investMore,
    // Invest more and Redeem belong to funds in the portfolio or with a SIP running (or placed in this session); every other scheme offers One Time and SIP.
    isHeld,
    cycleFundView: () => setFundView((fundView + 1) % FUND_VIEWS.length),
    holdingsStatement, capitalGains, elssStatement, accountDetails, securityOptions, settings, riskProfile, importFunds, showSwp, showStp,
    kit: { open, h, card, rows, note, button, empty }
  };
})();
