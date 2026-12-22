/* Redemption successful: the screen from the supplied picture, and the transition that carries the
   Slide To Redeem key into it. The picture is cut into layers (rd-*.webp) so the money can move. */
(function () {
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, ...kids) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...kids);
    return node;
  };
  const layer = (cls, src) => {
    const img = el('img', cls);
    img.src = src;
    img.alt = '';
    img.draggable = false;
    return img;
  };
  const rupees = value => '₹' + value.toLocaleString('en-IN', Number.isInteger(value) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Centres and widths of the coins in the picture's 972 x 540 illustration band.
  const COINS = [[258, 151, 90], [383, 94, 114], [529, 77, 120]];
  const FROM = [262, 270];                        // where they lift off: the top of the fund stacks

  function countUp(node, value, wait) {
    const start = performance.now() + wait;
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - start) / 750));
      if (t === 1) { node.textContent = rupees(value); return; }
      node.textContent = rupees(Math.round(value * (1 - Math.pow(1 - t, 3))));
      requestAnimationFrame(step);
    };
    node.textContent = rupees(0);
    requestAnimationFrame(step);
    setTimeout(() => { node.textContent = rupees(value); }, wait + 950);   // in case frames were paused
  }

  window.redeemSuccessView = function ({ amount, account, onDone, onOrders }) {
    const move = !still() && Boolean(document.body.animate);
    const coins = COINS.map(([x, y, w], i) => {
      const coin = layer('rs-coin', 'rd-coin' + (i + 1) + '.webp');
      coin.style.cssText = 'left:' + (x - w / 2) / 9.72 + '%;top:' + (y - w / 2) / 5.4 + '%;width:' + w / 9.72 + '%;--i:' + i;
      return coin;
    });
    const stage = el('div', 'rs-stage', layer('rs-arcs', 'rd-arcs.webp'), layer('rs-stacks', 'rd-stacks.webp'),
      layer('rs-bank', 'rd-bank.webp'), el('i', 'rs-arrive'), ...coins);
    // two comets of money that keep running along the arc to the bank
    const comets = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    comets.setAttribute('class', 'rs-comets');
    comets.setAttribute('viewBox', '0 0 972 540');
    comets.innerHTML = [0, 1].map(i => '<path style="--i:' + i + '" pathLength="100" d="M95 355C200 170 460 105 690 195"/>').join('');
    const burst = el('div', 'rs-burst', ...Array.from({ length: 12 }, (_, i) => {
      const spark = el('i', '');
      spark.style.cssText = '--a:' + (i * 30 + 10) + 'deg;--d:' + (i % 3 * 22 + 70);
      return spark;
    }));
    const dust = el('div', 'rs-dust', ...Array.from({ length: 16 }, (_, i) => {
      const mote = el('i', '');
      mote.style.cssText = 'left:' + (6 + (i * 37) % 89) + '%;--s:' + (2 + i % 3) + 'px;--t:' + (3.4 + (i % 5) * .7) + 's;--w:' + (-(i * .53) % 5) + 's';
      return mote;
    }));
    stage.append(comets, burst);
    stage.setAttribute('aria-hidden', 'true');
    dust.setAttribute('aria-hidden', 'true');

    const check = el('div', 'rs-check', el('i', 'rs-line'), el('span', 'rs-tick'), el('i', 'rs-line'));
    check.children[1].innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
    check.setAttribute('aria-hidden', 'true');

    const heading = el('h2', 'rs-title', 'Redemption successful');
    heading.tabIndex = -1;
    const total = el('strong', '', rupees(amount));
    const bank = el('span', 'rs-bank-icon');
    bank.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2.5 2.5 8v1.5h19V8zM4 11h3v7H4zm6.5 0h3v7h-3zM17 11h3v7h-3zM2.5 19.5h19V22h-19z"/></svg>';
    bank.setAttribute('aria-hidden', 'true');
    const press = (cls, text, run) => {
      const b = el('button', cls, text);
      b.type = 'button';
      b.addEventListener('click', run);
      return b;
    };
    const root = el('div', 'rs' + (move ? ' rs-move' : ''), dust, stage, check, heading, el('p', 'rs-amount', total),
      el('p', 'rs-card', bank, el('span', '', 'Transferred to bank account ', el('b', '', '•••• ' + account))),
      el('div', 'rs-foot', press('rs-orders', 'View orders', onOrders), press('rs-done', 'Done', onDone)));

    if (move) {
      countUp(total, amount, 200);
      // the coins lift off the stacks and follow the arc to their places, one after the other
      requestAnimationFrame(() => {
        const unit = stage.clientWidth / 972;
        coins.forEach((coin, i) => {
          const [x, y] = COINS[i];
          const dx = (FROM[0] - x) * unit, dy = (FROM[1] - y) * unit;
          coin.animate([
            { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.3) rotateY(540deg)', opacity: 0 },
            { opacity: 1, offset: .2 },
            { transform: 'translate(' + dx * .55 + 'px,' + (dy * .1 - 80 * unit) + 'px) scale(1.15) rotateY(220deg)', offset: .55 },
            { transform: 'translate(0,0) scale(1) rotateY(0deg)', opacity: 1 }
          ], { duration: 620, delay: 180 + i * 110, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
        });
      });
      setTimeout(() => { if (root.isConnected) { if (window.sfx) window.sfx('success'); if (navigator.vibrate) navigator.vibrate([18, 60, 28]); } }, 850);
    }
    return root;
  };

  // The key opens a black iris with a gold rim, throwing coins upward; the new screen is already
  // moving as the iris clears, so there is never a blank moment.
  window.redeemSweep = function (from, change) {
    if (still() || !document.body.animate || !from) { change(); return; }
    const box = from.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20;
    const veil = el('div', 'rs-veil'), ring = el('div', 'rs-ring'), sky = el('div', 'rs-sky');
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    [veil, ring, sky].forEach(node => node.setAttribute('aria-hidden', 'true'));
    document.body.append(veil, ring, sky);
    if (window.sfx) window.sfx('leap');

    const ease = 'cubic-bezier(.6,0,.2,1)';
    const at = r => 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)';
    veil.animate([{ clipPath: at(box.width / 3) }, { clipPath: at(far) }], { duration: 340, easing: ease, fill: 'forwards' });
    ring.animate([{ width: box.width / 2 + 'px', height: box.width / 2 + 'px', opacity: 1 },
      { width: far * 2 + 'px', height: far * 2 + 'px', opacity: 0 }], { duration: 560, easing: ease, fill: 'forwards' });

    for (let i = 0; i < 18; i++) {
      const coin = el('i', i % 3 ? 'rs-fly' : 'rs-fly rs-fly-coin', i % 3 ? '' : '₹');
      coin.style.left = x + 'px';
      coin.style.top = y + 'px';
      sky.append(coin);
      const side = (i / 17 - .5) * innerWidth * 1.1 + (innerWidth / 2 - x) * .7;
      const up = innerHeight * (.3 + (i * 7 % 11) / 22);
      coin.animate([
        { transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + side * .6 + 'px),calc(-50% - ' + up + 'px)) scale(1.1) rotate(200deg)', opacity: 1, offset: .55 },
        { transform: 'translate(calc(-50% + ' + side + 'px),calc(-50% - ' + up * .75 + 'px)) scale(.5) rotate(360deg)', opacity: 0 }
      ], { duration: 820 + (i % 4) * 70, delay: (i % 5) * 18, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' });
    }

    setTimeout(() => {
      change();
      veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => veil.remove();
    }, 340);
    setTimeout(() => { veil.remove(); ring.remove(); sky.remove(); }, 1250);
  };
})();
