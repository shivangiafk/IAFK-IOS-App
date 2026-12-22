/* Shows each fund house's own logo beside its schemes, in place of the generic scheme icon.
   window.amcLogo(fundName) gives the logo file for the fund house the scheme belongs to, or '' when there is none yet. */
(function () {
  const DIR = 'amc-logos/';
  // Fund house by the start of the scheme name.
  // [scheme-name start, file, 'full' when the file is already a full-bleed coloured square]
  const HOUSES = [
    [/^aditya birla/i, 'abslf-mf.webp', 'full'],
    [/^axis\b/i, 'axis-mf.webp'],
    [/^bajaj/i, 'bajaj-mf.webp', 'full'],
    [/^bandhan/i, 'bandhan-mf.webp', 'full'],
    [/^(bank of india|boi)\b/i, 'boi-mf.webp', 'full'],
    [/^baroda/i, 'baroda-mf.webp'],
    [/^canara/i, 'canara.png', 'full'],
    [/^dsp\b/i, 'dsp-mf.webp'],
    [/^edelweiss/i, 'edelweiss-mf.webp'],
    [/^franklin/i, 'franklin-mf.webp'],
    [/^hdfc\b/i, 'hdfc-mf.webp'],
    [/^helios/i, 'helios-mf.webp'],
    [/^hsbc\b/i, 'hsbc.png'],
    [/^icici/i, 'icici-mf.webp'],
    [/^invesco/i, 'invesco.png', 'full'],
    [/^iti\b/i, 'iti.webp'],
    [/^kotak\b/i, 'kotak-mf.webp'],
    [/^lic\b/i, 'lic-mf.webp'],
    [/^mahindra/i, 'mahindra-wm.webp'],
    [/^mirae\b/i, 'mirae.svg'],
    [/^motilal/i, 'motilal-mf.webp', 'full'],
    [/^nippon/i, 'nippon-india.webp'],
    [/^(parag parikh|ppfas)\b/i, 'ppfas-mf.webp'],
    [/^pgim\b/i, 'pgim.png'],
    [/^quantum\b/i, 'quantum-mf.webp', 'full'],
    [/^quant\b/i, 'quant.svg', 'full'],
    [/^sbi\b/i, 'sbi-mf.webp'],
    [/^sundaram/i, 'sundaram-mf.webp'],
    [/^tata\b/i, 'tata-mf.webp', 'full'],
    [/^union\b/i, 'union-mf.webp'],
    [/^uti\b/i, 'uti-mf.webp'],
    [/^whiteoak/i, 'whiteoak-mf.webp', 'full']
  ];
  const house = name => HOUSES.find(([pattern]) => pattern.test(String(name || '').trim()));
  window.amcLogo = name => { const hit = house(name); return hit ? DIR + hit[1] : ''; };
  window.amcLogoFull = name => !!(house(name) || [])[2];
  // A ready-made logo picture for screens that build their own markup (Invest more, cart).
  window.amcLogoImage = (name, className) => {
    const logo = window.amcLogo(name);
    if (!logo) return null;
    const img = document.createElement('img');
    img.className = (className || '') + ' amc-logo' + (window.amcLogoFull(name) ? ' amc-full' : '');
    img.src = logo; img.alt = ''; img.decoding = 'async'; img.setAttribute('aria-hidden', 'true');
    return img;
  };

  const text = node => (node ? node.textContent : '').trim();
  // Where each kind of row shows a scheme: how to read its name, and what to do with its icon.
  const PLACES = [
    { row: '.hr-row', name: '.hr-name', img: '.hr-icon' },                              // Explore lists
    { row: '.scheme-similar-row', name: 'span', img: 'img' },                          // similar funds
    { row: '.fund-search-result', name: '.fund-result-name', img: '.fsr-badge' },      // search results
    { row: '.watchlist-row', name: '.watchlist-fund-copy strong', back: '.wl-badge' }, // watchlist (picture is a background)
    { row: '.watchlist-picker-item', name: 'strong', back: '.wl-pick-badge' },       // Add funds list
    { row: '.scheme-hero', name: '#schemeDetailName', img: '#schemeDetailArt' },       // scheme details
    { row: '.investment-fund-hero', name: '#investmentFundName', img: '.investment-hero-art' },
    { row: '.pf-fund', name: '.pf-fund-name', add: 'prepend' },                        // portfolio holding
    { row: '.sip-card', name: '.sip-card-copy strong', add: 'prepend' }                // SIP list
  ];

  function decorate() {
    PLACES.forEach(place => document.querySelectorAll(place.row).forEach(row => {
      const name = text(row.querySelector(place.name));
      if (!name) return;
      const logo = window.amcLogo(name), full = !!(house(name) || [])[2];
      // Already done for this scheme, unless the screen has since put its own picture back.
      if (row.dataset.amcFor === name && !(logo && place.img && (row.querySelector(place.img) || {}).getAttribute && row.querySelector(place.img).getAttribute('src') !== logo)) return;
      row.dataset.amcFor = name;
      if (!logo) {
        // A screen that is reused for another scheme gets its own icon back.
        const back = place.img && row.querySelector(place.img);
        if (back && back.dataset.amcOrig) { back.src = back.dataset.amcOrig; back.classList.remove('amc-logo', 'amc-full'); }
        const mark = row.querySelector(':scope > .amc-mark');
        if (mark) mark.remove();
        row.classList.remove('has-amc');
        return;
      }
      if (place.img) {
        const img = row.querySelector(place.img);
        if (!img) return;
        if (!img.dataset.amcOrig && !img.classList.contains('amc-logo')) img.dataset.amcOrig = img.getAttribute('src') || '';
        img.src = logo;
        img.classList.add('amc-logo'); img.classList.toggle('amc-full', full);
        img.alt = '';
      } else if (place.back) {
        const badge = row.querySelector(place.back);
        if (!badge) return;
        badge.style.setProperty('background-image', 'url("' + logo + '")', 'important');
        badge.classList.add('amc-logo', 'amc-back'); badge.classList.toggle('amc-full', full);
      } else if (place.add) {
        let mark = row.querySelector(':scope > .amc-mark');
        if (!mark) { mark = document.createElement('img'); mark.className = 'amc-mark amc-logo' + (full ? ' amc-full' : ''); mark.alt = ''; mark.decoding = 'async'; row.prepend(mark); row.classList.add('has-amc'); }
        mark.src = logo; mark.classList.toggle('amc-full', full);
      }
    }));
  }
  let queued = false;
  const schedule = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; decorate(); }); };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src'] });
  decorate();
})();
