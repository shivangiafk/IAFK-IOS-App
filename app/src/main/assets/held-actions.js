/* A fund the client already holds always offers Redeem and Invest more on its details page, wherever it was
   opened from: SIPs, search, watchlist, collections, cart or Similar funds. Any other fund keeps One Time and SIP.
   Invest more sits on the left and Redeem on the right. The two buttons are the same ones, so the page needs no second bar; flows.js sends their taps to the right place. */
(function () {
  const bar = document.querySelector('#schemeDetailsPage .scheme-cart-bar');
  const left = document.getElementById('schemeOneTimeButton');
  const right = document.getElementById('schemeSipButton');
  const draw = window.renderSchemeDetails;
  if (!bar || !left || !right || !draw || !window.flows || !flows.isHeld) return;

  const ICONS = {
    'One time': '<rect x="2" y="4.500" width="20" height="15" rx="2.500"/><path d="M2 9.500h20M16 15h2.500"/>',
    SIP: '<path d="M4.500 10A8 8 0 0 1 19 8M19 3.500V8h-4.500M19.500 14A8 8 0 0 1 5 16M5 20.500V16h4.500"/>',
    'Invest more': '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    Redeem: '<path d="M19 8V6a2 2 0 0 0-2-2H5.500a2.500 2.500 0 0 0 0 5H19a1 1 0 0 1 1 1v2M3 6.500V18a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-2M21 12h-4a2.500 2.500 0 0 0 0 5h4z"/>'
  };
  const NOTES = { 'One time': 'Invest a lump sum', SIP: 'Invest regularly', 'Invest more': 'Add to this fund', Redeem: 'Withdraw to bank' };
  const word = (button, label, caption) => {
    button.setAttribute('aria-label', label + '. ' + NOTES[label]);
    const text = button.querySelector('span'), icon = button.querySelector('svg');
    if (text) { text.textContent = caption; text.dataset.note = NOTES[label]; }
    if (icon) icon.innerHTML = ICONS[label];
  };

  function sync(name) {
    const held = flows.isHeld(name);
    bar.classList.toggle('is-held', held);
    // Held funds read Invest more | Redeem; others keep One time | SIP. Moving the buttons keeps tab order matching what is seen.
    if (left.parentNode === right.parentNode) {
      const rightFirst = !!(right.compareDocumentPosition(left) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (held && !rightFirst) left.parentNode.insertBefore(right, left);
      if (!held && rightFirst) left.parentNode.insertBefore(left, right);
    }
    if (held) {
      word(left, 'Redeem', 'Redeem');
      word(right, 'Invest more', 'Invest more');
      left.classList.remove('selected');
      right.classList.add('selected');
      left.setAttribute('aria-pressed', 'false');
      right.setAttribute('aria-pressed', 'true');
    } else {
      word(left, 'One time', 'One time');
      word(right, 'SIP', 'SIP');
    }
  }

  window.renderSchemeDetails = function (fund) {
    const result = draw.apply(this, arguments);
    sync(fund.name);
    return result;
  };
})();
