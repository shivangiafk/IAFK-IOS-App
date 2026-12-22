// The buy buttons are picture keys in moving layers (key-*.png): the gold objects and the lettering lie over a blank
// pill. A scheme's two buttons carry both sets, because on a held fund they become Invest more and Redeem.
(() => {
  const SIP = ['s-s1', 's-a1', 's-s2', 's-a2', 's-s3', 's-a3', 's-text'];
  const PARTS = {
    schemeOneTimeButton: ['o-coin', 'o-text', 'r-b', 'r-a', 'r-text'],
    schemeSipButton: [...SIP, 'm-b', 'm-a', 'm-text'],
    investmentRedeemButton: ['r-b', 'r-a', 'r-text'],
    investmentMoreButton: ['m-b', 'm-a', 'm-text']
  };
  for (const [id, parts] of Object.entries(PARTS)) {
    const button = document.getElementById(id);
    if (!button || button.querySelector('.k-layer')) continue;
    for (const part of parts) {
      const layer = document.createElement('i');
      layer.className = 'k-layer k-' + part;
      layer.setAttribute('aria-hidden', 'true');
      button.append(layer);
    }
  }
})();
