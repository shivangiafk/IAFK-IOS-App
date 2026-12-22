/* Secure your account: a sci-fi fingerprint scanner drawn over the shield artwork. One 5.2s cycle:
   the brackets lock on, a laser sweeps the shield down and back lighting up whatever it crosses,
   points are mapped on the print while the outer arc fills, then the lock pulses. All coordinates
   are those of the 899 x 1750 background picture, so it fits every screen size. */
(function () {
  const art = document.querySelector('#setup .security-art-screen');
  const still = art && art.querySelector('.security-setup-still');
  if (!still) return;
  const CX = 450, CY = 555;
  const SHIELD = 'M450 399 605 447C609 589 569 678 450 747 331 678 291 589 295 447Z';
  const at = (r, deg) => [(CX + r * Math.cos(deg * Math.PI / 180)).toFixed(1), (CY + r * Math.sin(deg * Math.PI / 180)).toFixed(1)];
  const arc = (r, from, to) => 'M' + at(r, from) + 'A' + r + ' ' + r + ' 0 ' + (to - from > 180 ? 1 : 0) + ' 1 ' + at(r, to);

  // dial ticks, every fifth one longer
  let ticks = '';
  for (let i = 0; i < 90; i++) ticks += 'M' + at(i % 5 ? 207 : 202, i * 4) + 'L' + at(213, i * 4);

  // points found on the print, and the links between them
  const points = [[450, 487], [397, 521], [505, 516], [432, 548], [478, 566], [385, 592], [521, 590], [446, 612], [413, 644], [488, 640]];
  const links = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [1, 5], [4, 6], [3, 7], [5, 8], [7, 8], [7, 9], [6, 9]];
  const map = links.map(([a, b], i) => '<path class="bs-link" pathLength="1" style="--i:' + i + '" d="M' + points[a] + 'L' + points[b] + '"/>').join('') +
    points.map(([x, y], i) => '<g class="bs-point" style="--i:' + i + '"><circle cx="' + x + '" cy="' + y + '" r="10"/><circle class="bs-core" cx="' + x + '" cy="' + y + '" r="3.6"/></g>').join('');

  const corner = (x, y, dx, dy) => '<g class="bs-corner" style="--x:' + dx * 26 + 'px;--y:' + dy * 26 + 'px"><path d="M' + x + ' ' + (y - dy * 42) + 'V' + y + 'H' + (x - dx * 42) + '"/></g>';
  const motes = Array.from({ length: 16 }, (_, i) =>
    '<circle class="bs-mote" cx="' + (318 + (i * 83) % 268) + '" cy="760" r="' + (1.8 + (i % 3)) + '" style="--t:' + (2.6 + (i % 5) * .5) + 's;--w:' + (-i * .43).toFixed(2) + 's;--r:' + (-(90 + (i * 47) % 190)) + 'px"/>').join('');

  const svg = '<svg class="bs-hud" viewBox="0 0 899 1750" preserveAspectRatio="none">' +
    '<defs><clipPath id="bsShield"><path d="' + SHIELD + '"/></clipPath>' +
    '<linearGradient id="bsTrail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc83c" stop-opacity="0"/><stop offset="1" stop-color="#ffc83c" stop-opacity=".5"/></linearGradient>' +
    '<linearGradient id="bsLead" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc83c" stop-opacity=".5"/><stop offset="1" stop-color="#ffc83c" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="bsBeam" gradientUnits="userSpaceOnUse" x1="250" y1="0" x2="650" y2="0"><stop offset="0" stop-color="#ffc83c" stop-opacity="0"/><stop offset=".2" stop-color="#ffd86a"/><stop offset=".5" stop-color="#fffdf2"/><stop offset=".8" stop-color="#ffd86a"/><stop offset="1" stop-color="#ffc83c" stop-opacity="0"/></linearGradient>' +
    '<pattern id="bsGrid" width="23" height="23" patternUnits="userSpaceOnUse"><path d="M23 0H0V23" fill="none" stroke="#ffd45a" stroke-width="1.2"/></pattern></defs>' +
    // holographic grid and the laser, inside the shield
    '<g clip-path="url(#bsShield)"><rect class="bs-grid" x="290" y="395" width="320" height="360" fill="url(#bsGrid)"/>' +
    '<g class="bs-sweep"><rect class="bs-trail" x="285" y="325" width="330" height="80" fill="url(#bsTrail)"/><rect class="bs-lead" x="285" y="405" width="330" height="80" fill="url(#bsLead)"/></g></g>' +
    '<g class="bs-sweep"><rect x="250" y="400" width="400" height="11" rx="5" fill="url(#bsBeam)" opacity=".4"/><rect x="262" y="403.5" width="376" height="3.4" rx="1.7" fill="url(#bsBeam)"/>' +
    '<circle cx="262" cy="405" r="6" fill="#fff3c4"/><circle cx="638" cy="405" r="6" fill="#fff3c4"/></g>' +
    map +
    corner(338, 463, -1, -1) + corner(562, 463, 1, -1) + corner(338, 663, -1, 1) + corner(562, 663, 1, 1) +
    // the instrument rings around the shield
    '<g class="bs-dial"><path d="' + ticks + '"/></g>' +
    '<g class="bs-orbit"><path d="' + arc(194, -62, -8) + '"/><path d="' + arc(194, 118, 172) + '"/><circle cx="' + at(194, -8)[0] + '" cy="' + at(194, -8)[1] + '" r="6"/><circle cx="' + at(194, 172)[0] + '" cy="' + at(194, 172)[1] + '" r="6"/></g>' +
    '<g class="bs-orbit bs-orbit2"><path d="' + arc(224, 150, 205) + '"/><path d="' + arc(224, -30, 25) + '"/></g>' +
    '<path class="bs-progress" pathLength="100" d="' + arc(213, -90, 269.9) + '"/>' +
    // the lock-on pulse, and dust rising from the light underneath
    '<path class="bs-echo" d="' + SHIELD + '"/><path class="bs-echo bs-echo2" d="' + SHIELD + '"/>' +
    '<ellipse class="bs-floor" cx="450" cy="766" rx="150" ry="20"/><ellipse class="bs-floor bs-floor2" cx="450" cy="766" rx="150" ry="20"/>' +
    motes + '</svg>';

  const layer = document.createElement('div');
  layer.className = 'bio-scan';
  layer.setAttribute('aria-hidden', 'true');
  // a brighter copy of the picture, shown only in the thin band under the laser
  layer.innerHTML = '<div class="bs-shape"><img class="bs-lit" src="' + still.getAttribute('src') + '" alt=""></div>' + svg;
  art.querySelector('.security-setup-ui').after(layer);
})();
