/* Collection screens: the list behind each tile under Collections on Explore.
   All figures are sample demo data, not market data. */
(function () {
  const page = document.getElementById('highReturnPage');
  if (!page) return;
  // Rows are [fund id, name, badge, [1Y, 3Y, 5Y]], listed in the default order.
  const COLLECTIONS = {
    'high-return': { title: 'High return', text: 'Funds with high returns in the last 3–5 years', funds: [
      ['hr-axis-silver', 'Axis Silver FoF Fund', 'Good', [38.14, 30.22, 17.36]],
      ['hr-uti-silver', 'UTI Silver ETF FoF Fund', 'Good', [37.82, 30.36, 17.05]],
      ['hr-uti-gold', 'UTI Gold ETF FoF Fund', 'Good', [33.47, 28.83, 16.42]],
      ['hr-quantum-gold', 'Quantum Gold ETF FoF Fund', 'Good', [33.19, 28.65, 16.28]],
      ['hr-kotak-global', 'Kotak Global Emerging Market Overseas Equity Active FoF Fund', 'Good', [24.52, 20.69, 9.74]],
      ['hr-hdfc-transport', 'HDFC Transportation and Logistics Fund', 'Good', [16.08, 22.14, 18.91]],
      ['hr-iti-smallcap', 'ITI Small Cap Fund', 'Best Pick', [11.63, 18.89, 19.47]],
      ['tata-digital', 'Tata Digital India Fund', 'Good', [19.26, 12.84, 21.42]]
    ] },
    'best-sip': { title: 'Best SIP funds', text: 'Popular picks for investing every month', funds: [
      ['parag-parikh', 'Parag Parikh Flexi Cap Fund', 'Best Pick', [16.82, 17.16, 19.84]],
      ['quant-smallcap', 'Quant Small Cap Fund Regular Plan Growth', 'Good', [18.65, 24.10, 29.32]],
      ['hdfc-midcap', 'HDFC Mid-Cap Opportunities Fund', 'Good', [18.64, 18.27, 22.45]],
      ['boi-flexi', 'Bank of India Flexi Cap Fund', 'Good', [12.40, 16.32, 17.08]],
      ['mirae-elss', 'Mirae Asset ELSS Tax Saver Fund Regular Growth', 'Good', [14.20, 15.85, 17.62]],
      ['canara-bluechip', 'Canara Robeco Bluechip Equity Fund Regular Growth', 'Good', [10.40, 14.95, 15.74]],
      ['lic-elss', 'LIC MF ELSS Tax Saver Fund', 'Good', [14.08, 15.24, 16.58]],
      ['sundaram-services', 'Sundaram Services Fund', 'Good', [15.86, 18.42, 20.64]]
    ] },
    'flexi-cap': { title: 'Flexi Cap', text: 'Funds that invest across large, mid and small companies', funds: [
      ['parag-parikh', 'Parag Parikh Flexi Cap Fund', 'Best Pick', [16.82, 17.16, 19.84]],
      ['quant-flexi', 'Quant Flexi Cap Fund', 'Good', [17.92, 19.46, 23.18]],
      ['hdfc-flexi', 'HDFC Flexi Cap Fund', 'Good', [15.38, 16.98, 20.06]],
      ['boi-flexi', 'Bank of India Flexi Cap Fund', 'Good', [12.40, 16.32, 17.08]],
      ['sbi-flexi', 'SBI Flexi Cap Fund', 'Good', [16.24, 14.72, 15.36]],
      ['abslf-flexi', 'Aditya Birla Sun Life Flexi Cap Fund', 'Good', [15.12, 16.04, 18.22]],
      ['bajaj-flexi', 'Bajaj Finserv Flexi Cap Fund', 'Good', [14.66, 17.38, 18.29]],
      ['dsp-flexi', 'DSP Flexi Cap Fund', 'Good', [15.64, 16.72, 18.04]],
      ['franklin-flexi', 'Franklin India Flexi Cap Fund', 'Good', [14.38, 15.96, 17.74]],
      ['helios-flexi', 'Helios Flexi Cap Fund', 'Good', [13.92, 15.48, 16.71]],
      ['mahindra-flexi', 'Mahindra Manulife Flexi Cap Fund', 'Good', [15.28, 17.12, 18.00]],
      ['motilal-flexi', 'Motilal Oswal Flexi Cap Fund', 'Good', [18.12, 19.88, 16.34]],
      ['union-flexi', 'Union Flexi Cap Fund', 'Good', [13.74, 15.62, 17.18]]
    ] },
    'large-cap': { title: 'Large Cap', text: 'Funds that invest in big, established companies', funds: [
      ['invesco-large', 'Invesco India Large Cap Fund', 'Best Pick', [13.52, 15.11, 16.24]],
      ['canara-bluechip', 'Canara Robeco Bluechip Equity Fund Regular Growth', 'Good', [10.40, 14.95, 15.74]],
      ['sbi-bluechip', 'SBI Bluechip Fund', 'Good', [14.21, 13.96, 15.12]],
      ['axis-bluechip', 'Axis Large Cap Fund Regular Growth', 'Good', [14.06, 13.58, 13.27]],
      ['sbi-large', 'SBI Large Cap Fund', 'Good', [13.86, 13.34, 14.88]],
      ['abslf-frontline', 'Aditya Birla Sun Life Frontline Equity Fund', 'Good', [13.84, 14.62, 15.88]],
      ['bandhan-large', 'Bandhan Large Cap Fund', 'Good', [12.74, 13.96, 14.82]],
      ['baroda-large', 'Baroda BNP Paribas Large Cap Fund', 'Good', [13.18, 14.28, 15.36]],
      ['edelweiss-large', 'Edelweiss Large Cap Fund', 'Good', [12.96, 14.14, 15.02]],
      ['icici-bluechip', 'ICICI Prudential Bluechip Fund', 'Good', [14.52, 15.34, 16.92]],
      ['lic-large', 'LIC MF Large Cap Fund', 'Good', [12.28, 13.62, 14.48]],
      ['nippon-large', 'Nippon India Large Cap Fund', 'Good', [14.96, 16.48, 18.04]]
    ] },
    'mid-cap': { title: 'Mid Cap', text: 'Funds that invest in mid-sized, growing companies', funds: [
      ['hsbc-midcap', 'HSBC Midcap Fund', 'Best Pick', [17.46, 21.16, 19.58]],
      ['whiteoak-midcap', 'WhiteOak Capital Mid Cap Fund', 'Good', [16.31, 19.58, 20.14]],
      ['hdfc-midcap', 'HDFC Mid-Cap Opportunities Fund', 'Good', [18.64, 18.27, 22.45]],
      ['pgim-midcap', 'PGIM India Midcap Opportunities Fund Regular Growth', 'Good', [9.85, 14.60, 21.07]],
      ['baroda-mid', 'Baroda BNP Paribas Mid Cap Fund', 'Good', [16.42, 19.06, 20.48]],
      ['dsp-mid', 'DSP Midcap Fund', 'Good', [17.08, 19.74, 21.36]],
      ['edelweiss-mid', 'Edelweiss Mid Cap Fund', 'Good', [18.24, 20.58, 22.14]],
      ['icici-midcap', 'ICICI Prudential Midcap Fund', 'Good', [16.86, 19.28, 20.94]],
      ['mahindra-mid', 'Mahindra Manulife Mid Cap Fund', 'Good', [17.64, 20.32, 22.46]],
      ['motilal-mid', 'Motilal Oswal Midcap Fund', 'Good', [21.46, 26.84, 24.18]],
      ['sundaram-mid', 'Sundaram Mid Cap Fund', 'Good', [16.54, 19.22, 21.08]]
    ] },
    'small-cap': { title: 'Small Cap', text: 'Funds that invest in smaller companies with room to grow', funds: [
      ['quant-smallcap', 'Quant Small Cap Fund Regular Plan Growth', 'Best Pick', [18.65, 24.10, 29.32]],
      ['sbi-smallcap', 'SBI Small Cap Fund', 'Good', [21.37, 20.84, 23.51]],
      ['hr-iti-smallcap', 'ITI Small Cap Fund', 'Good', [11.63, 18.89, 19.47]],
      ['bajaj-small', 'Bajaj Finserv Small Cap Fund', 'Good', [17.92, 21.46, 23.00]],
      ['bandhan-small', 'Bandhan Small Cap Fund', 'Good', [19.84, 25.62, 27.18]],
      ['franklin-small', 'Franklin India Smaller Companies Fund', 'Good', [16.72, 22.84, 24.62]],
      ['helios-small', 'Helios Small Cap Fund', 'Good', [16.18, 20.06, 21.03]],
      ['nippon-small', 'Nippon India Small Cap Fund', 'Good', [20.18, 24.72, 30.06]],
      ['tata-small', 'Tata Small Cap Fund', 'Good', [18.42, 23.64, 25.88]],
      ['union-small', 'Union Small Cap Fund', 'Good', [17.34, 21.92, 23.46]]
    ] }
  };
  const PERIODS = [['3Y', 1], ['5Y', 2], ['1Y', 0]];
  let key = 'high-return', period = 0, sort = 'picked';
  const list = page.querySelector('.hr-list'), sortBtn = page.querySelector('.hr-sort'), menu = page.querySelector('.hr-menu');
  const periodBtn = page.querySelector('.hr-period');
  const fmt = v => (v > 0 ? '+' : '') + v.toFixed(2) + '%';

  // Scheme Details shows the same 1Y and 3Y figures as these lists, including funds that had none.
  Object.values(COLLECTIONS).forEach(c => c.funds.forEach(([id, , , r]) => {
    const stats = SCHEME_STATS[id] || (SCHEME_STATS[id] = {});
    if (!stats.threeYear) stats.threeYear = fmt(r[1]);
    if (stats.oneYear === '—') stats.oneYear = fmt(r[0]);
  }));

  function render() {
    const [label, col] = PERIODS[period];
    const rows = COLLECTIONS[key].funds.slice();
    if (sort === 'high') rows.sort((a, b) => b[3][col] - a[3][col]);
    if (sort === 'low') rows.sort((a, b) => a[3][col] - b[3][col]);
    if (sort === 'name') rows.sort((a, b) => a[1].localeCompare(b[1]));
    list.innerHTML = rows.map(([id, name, badge, r], i) =>
      '<li style="--i:' + i + '"><button type="button" class="hr-row" data-id="' + id + '"><img class="hr-icon" src="wl-fund-icon.svg" alt="">' +
      '<span><span class="hr-name">' + name + '</span><span class="hr-badge">' + badge + '</span></span>' +
      '<span class="hr-value' + (r[col] < 0 ? ' down' : '') + '">' + fmt(r[col]) + '</span></button>' +
      '<button type="button" class="cart-chip" data-fund="' + name + '"></button></li>').join('');
    if (window.syncCart) window.syncCart();
    periodBtn.querySelector('span').textContent = label + ' returns';
    periodBtn.setAttribute('aria-label', label + ' returns shown. Change period');
    menu.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.sort === sort)));
  }
  const closeMenu = () => { menu.hidden = true; sortBtn.setAttribute('aria-expanded', 'false'); };

  sortBtn.addEventListener('click', () => {
    const open = menu.hidden;
    menu.hidden = !open; sortBtn.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    sort = b.dataset.sort; closeMenu(); render(); sortBtn.focus({ preventScroll: true });
  });
  page.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.hr-menu,.hr-sort')) closeMenu(); });
  page.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { e.stopPropagation(); closeMenu(); sortBtn.focus(); } });
  periodBtn.addEventListener('click', () => { period = (period + 1) % PERIODS.length; render(); });
  list.addEventListener('click', e => { const row = e.target.closest('.hr-row'); if (row) openSchemeDetails(row.dataset.id); });
  page.querySelector('.hr-back').addEventListener('click', () => nav.back());

  // Called by nav.js whenever a collection comes on screen.
  window.renderCollection = id => {
    if (!COLLECTIONS[id]) return;
    closeMenu();
    if (id !== key) { key = id; period = 0; sort = 'picked'; }
    page.querySelector('h1').textContent = COLLECTIONS[id].title;
    page.querySelector('.hr-head p').textContent = COLLECTIONS[id].text;
    page.setAttribute('aria-label', COLLECTIONS[id].title + ' funds');
    render();
  };
  window.openCollection = id => nav.go({ type: 'collection', id });
  render();
})();
