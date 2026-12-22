/* Payment successful: the screen after a one-time payment, and the gold sweep that carries the
   Slide To Invest coin into it. */
(function () {
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, ...kids) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...kids);
    return node;
  };
  const press = (cls, run, ...kids) => {
    const b = el('button', cls, ...kids);
    b.type = 'button';
    b.addEventListener('click', run);
    return b;
  };
  const coinImage = cls => {
    const img = el('img', cls);
    img.src = 'success-coin.webp';
    img.alt = '';
    img.draggable = false;
    return img;
  };

  // next business day: the NAV the order is priced at
  function navDay() {
    const day = new Date();
    do { day.setDate(day.getDate() + 1); } while (day.getDay() === 0 || day.getDay() === 6);
    return day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }

  window.paymentSuccessView = function ({ amount, method, sip, folio, onDone }) {
    const coin = el('div', 'ps-coin',
      el('i', 'ps-shadow'), el('i', 'ps-ring'), el('i', 'ps-ring ps-ring2'),
      el('div', 'ps-float', el('div', 'ps-flip', coinImage(''), coinImage('ps-shine'))),
      // sparks thrown out as the coin lands: angle, distance, delay
      ...[[-150, 74, 0], [-108, 88, 40], [-62, 80, 10], [-20, 92, 60], [24, 72, 20], [158, 84, 50], [200, 70, 30], [-84, 62, 90]].map(([a, d, w]) => {
        const s = el('i', 'ps-spark');
        s.style.cssText = '--a:' + a + 'deg;--d:' + d + 'px;--w:' + w + 'ms';
        return s;
      }));
    coin.setAttribute('aria-hidden', 'true');

    const mark = el('span', 'ps-mark', method.mark);
    mark.dataset.method = method.id;
    mark.setAttribute('aria-hidden', 'true');

    const heading = el('h2', '', sip ? 'SIP' : 'Payment', el('br', ''), sip ? 'registered' : 'successful');
    heading.tabIndex = -1;

    // Where the money went: from the bank, past the check, to the fund house.
    const icon = (cls, path) => {
      const box = el('span', cls);
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
      return box;
    };
    const stop = (cls, path, name) => el('div', 'ps-stop ' + cls, icon('ps-node', path), el('span', 'ps-name', name));
    const wire = el('div', 'ps-wire', el('i', 'ps-line'), el('i', 'ps-line ps-sent'),
      icon('ps-pass', 'm5 12.5 4.5 4.5L19 7.5'), el('div', 'ps-travel', el('b', 'ps-token', '₹')));
    wire.setAttribute('aria-hidden', 'true');
    const flow = el('section', 'ps-card ps-flow',
      el('div', 'ps-path',
        stop('ps-from', 'M3.5 9.5 12 4l8.5 5.5zM6 12v5m4-5v5m4-5v5m4-5v5M4 20h16', 'Your bank'),
        wire,
        stop('ps-to', 'M5 19V13m7 6V9m7 10V5', 'AMC')),
      el('p', 'ps-safe', icon('', 'm5 12.5 4.5 4.5L19 7.5'), el('span', '', el('strong', 'ps-amount', amount), sip ? ' ' + (sip.per || 'a month') + ', first on ' + sip.first : ' is on its way to the AMC')),
      folio && folio.number ? el('p', 'ps-folio', (folio.mode === 'new' ? 'New folio ' : 'Folio ') + folio.number) : '');

    // Done: a check mark beside the word, with a gloss and a slow glint drawn in CSS
    const doneLabel = () => {
      const t = el('span', 'ps-done-in', icon('ps-done-check', 'm5 12.5 4.5 4.5L19 7.5'), el('span', '', 'Done'));
      return t;
    };

    const root = el('div', 'ps',
      el('section', 'ps-card ps-hero', el('i', 'ps-accent'), heading, coin),
      flow,
      // what happens next: the date units arrive (one time) or the first instalment (SIP)
      el('p', 'ps-pill', sip ? (sip.phrase || 'Monthly on ' + sip.day) : 'Units on ' + navDay()),
      el('p', 'ps-next', sip ? 'First instalment ' + (sip.first || '') + '. Stop or pause anytime in SIPs.' : 'Allotted at that day\u2019s NAV. They appear in your portfolio then.'),
      el('div', 'ps-foot', press('ps-done', onDone, doneLabel())));
    root.setAttribute('role', 'status');
    return root;
  };

  /* Gold confetti: small coins that tumble, paper ribbons and four-point glints, thrown from the
     point where the coin lands. Draws on its own layer and removes itself when the last piece fades. */
  function confetti(x, y, size) {
    const canvas = el('canvas', 'ps-fx');
    canvas.setAttribute('aria-hidden', 'true');
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    document.body.append(canvas);
    const pen = canvas.getContext('2d');
    const any = (a, b) => a + Math.random() * (b - a);
    const golds = ['#ffe08a', '#ffc633', '#f0a70c', '#fff3cc'];
    const bits = [];
    const throwSome = (count, kind, slow, fast, lift, wait) => {
      for (let i = 0; i < count; i++) {
        const angle = any(0, Math.PI * 2), speed = any(slow, fast);
        bits.push({
          kind, wait, x: x + Math.cos(angle) * size * .3, y: y + Math.sin(angle) * size * .3,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - lift,
          r: kind === 'coin' ? any(5, 11) : any(3.5, 7), turn: any(0, 6.3), spin: any(-9, 9),
          flip: any(0, 6.3), flap: any(7, 15), life: any(1.5, 2.5), age: 0,
          color: golds[(Math.random() * golds.length) | 0]
        });
      }
    };
    throwSome(34, 'coin', 180, 520, 250, 0);
    throwSome(46, 'ribbon', 200, 620, 220, 0);
    throwSome(26, 'glint', 90, 430, 60, 0);
    throwSome(16, 'coin', 100, 320, 330, .28);
    let last = performance.now();
    const frame = now => {
      const dt = Math.min((now - last) / 1000, .034);
      last = now;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, innerWidth, innerHeight);
      let alive = 0;
      for (const b of bits) {
        if (b.wait > 0) { b.wait -= dt; alive++; continue; }
        b.age += dt;
        if (b.age > b.life || b.y > innerHeight + 30) continue;
        alive++;
        const drag = Math.pow(b.kind === 'ribbon' ? .12 : .3, dt);
        b.vx *= drag;
        b.vy = b.vy * drag + (b.kind === 'glint' ? 120 : 620) * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.turn += b.spin * dt;
        b.flip += b.flap * dt;
        pen.save();
        pen.globalAlpha = Math.min(1, (b.life - b.age) / .5);
        pen.translate(b.x, b.y);
        pen.rotate(b.turn);
        pen.fillStyle = b.color;
        if (b.kind === 'coin') {
          pen.scale(Math.max(.12, Math.abs(Math.cos(b.flip))), 1);
          pen.beginPath(); pen.arc(0, 0, b.r, 0, 6.2832); pen.fillStyle = '#e9a20c'; pen.fill();
          pen.beginPath(); pen.arc(0, 0, b.r * .72, 0, 6.2832); pen.fillStyle = b.color; pen.fill();
        } else if (b.kind === 'ribbon') {
          pen.scale(1, Math.cos(b.flip));
          pen.fillRect(-b.r * .45, -b.r * 1.3, b.r * .9, b.r * 2.6);
        } else {
          const r = b.r * (.55 + .65 * Math.abs(Math.sin(b.flip)));
          pen.beginPath();
          pen.moveTo(0, -r * 1.7); pen.quadraticCurveTo(0, 0, r * 1.7, 0); pen.quadraticCurveTo(0, 0, 0, r * 1.7);
          pen.quadraticCurveTo(0, 0, -r * 1.7, 0); pen.quadraticCurveTo(0, 0, 0, -r * 1.7);
          pen.fill();
        }
        pen.restore();
      }
      if (alive) requestAnimationFrame(frame); else canvas.remove();
    };
    requestAnimationFrame(frame);
    setTimeout(() => canvas.remove(), 4200);       // in case frames were paused
  }

  // "₹1,000.55" counts up from zero and finishes on exactly the same text.
  function countUp(node, text, ms) {
    const value = Number(text.replace(/[^\d.]/g, ''));
    if (!value) { node.textContent = text; return; }
    const from = performance.now();
    const step = now => {
      const t = Math.min(1, (now - from) / ms);
      if (t === 1) { node.textContent = text; return; }
      node.textContent = '₹' + Math.round(value * (1 - Math.pow(1 - t, 3))).toLocaleString('en-IN');
      requestAnimationFrame(step);
    };
    node.textContent = '₹0';
    requestAnimationFrame(step);
    setTimeout(() => { node.textContent = text; }, ms + 120);
  }

  /* The celebration. A gold circle grows out of the slider, the coin leaps from it to the middle of
     the screen spinning, lands with a flash, shockwaves and confetti while the amount counts up,
     then flies into its place on the receipt as the cards arrive. Tapping skips to the receipt. */
  window.paymentSweep = function (from, change) {
    if (still() || !document.body.animate) { change(); return; }
    const box = from.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20;
    const size = Math.min(innerWidth * .56, innerHeight * .3, 230);
    const cx = innerWidth / 2, cy = innerHeight * .39;

    const coin = el('div', 'ps-big', el('div', 'ps-spin', coinImage(''), coinImage('ps-gleam')));
    coin.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (cx - size / 2) + 'px;top:' + (cy - size / 2) + 'px';
    const title = el('p', 'ps-say', ...'Payment successful'.split(' ').map((word, i) => {
      const s = el('span', '', word);
      s.style.setProperty('--i', i);
      return s;
    }));
    const total = el('strong', 'ps-total');
    
    const words = el('div', 'ps-words', title, total);
    words.style.top = (cy + size / 2 + 22) + 'px';
    const light = el('div', 'ps-light', el('i', 'ps-rays'), el('i', 'ps-wave'), el('i', 'ps-wave'), el('i', 'ps-wave'), el('i', 'ps-flash'));
    light.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;--s:' + size + 'px';
    const back = el('div', 'ps-back');
    const veil = el('div', 'ps-veil', back, light, coin, words);
    veil.setAttribute('aria-hidden', 'true');
    document.body.append(veil);

    const at = r => 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)';
    veil.animate([{ clipPath: at(box.width / 3) }, { clipPath: at(far) }], { duration: 460, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' })
      .onfinish = function () { veil.style.clipPath = 'none'; this.cancel(); };

    if (window.sfx) window.sfx('leap');

    // the leap: from the slider, up past the middle, spinning, then it drops onto its spot
    const dx = x - cx, dy = y - cy, small = box.width / size;
    coin.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + small + ')', offset: 0, easing: 'cubic-bezier(.3,.6,.4,1)' },
      { transform: 'translate(' + dx * .18 + 'px,' + -size * .42 + 'px) scale(1.32)', offset: .66, easing: 'cubic-bezier(.6,0,.9,.5)' },
      { transform: 'translate(0,0) scale(.9)', offset: .86, easing: 'cubic-bezier(.2,.7,.3,1)' },
      { transform: 'translate(0,0) scale(1)', offset: 1 }
    ], { duration: 920, delay: 80, fill: 'both' });
    coin.firstChild.animate([{ transform: 'rotateY(-1080deg) rotateZ(-30deg)' }, { transform: 'rotateY(0deg) rotateZ(0deg)' }],
      { duration: 900, delay: 80, easing: 'cubic-bezier(.25,.65,.3,1)', fill: 'both' });

    let root = null, landed = false;
    const timers = [];
    const later = (ms, run) => timers.push(setTimeout(run, ms));

    later(480, () => {
      change();
      root = document.querySelector('#flowPage .ps');
      if (!root) return;
      total.dataset.final = root.querySelector('.ps-amount').textContent;
      root.classList.add('ps-wait');
    });

    later(870, () => {                              // impact
      veil.classList.add('hit');
      if (window.sfx) window.sfx('success');
      countUp(total, total.dataset.final || '', 850);
      confetti(cx, cy, size);
      veil.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(7px)' }, { transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], { duration: 300, easing: 'ease-out' });
      if (navigator.vibrate) navigator.vibrate([22, 70, 34]);
    });

    function land() {
      if (landed) return;
      landed = true;
      timers.forEach(clearTimeout);
      if (!root) { change(); root = document.querySelector('#flowPage .ps'); }
      const gone = () => { veil.remove(); if (root) root.classList.remove('ps-wait'); };
      if (!root || !root.isConnected) { gone(); return; }

      // measure where the coin belongs with the entrance animations out of the way
      root.classList.remove('ps-wait');
      root.classList.add('ps-measure');
      const home = root.querySelector('.ps-coin').getBoundingClientRect();
      root.classList.remove('ps-measure');
      root.classList.add('ps-arrive');              // cards start rising; the receipt's coin stays hidden
      veil.classList.add('leaving');
      if (window.sfx) window.sfx('land');

      const now = getComputedStyle(coin).transform;
      coin.getAnimations().forEach(a => a.cancel());
      coin.firstChild.getAnimations().forEach(a => a.cancel());
      const mx = home.left + home.width / 2 - cx, my = home.top + home.height / 2 - cy, k = home.width / size;
      coin.animate([
        { transform: now === 'none' ? 'translate(0,0)' : now },
        { transform: 'translate(' + mx + 'px,' + my + 'px) scale(' + k + ')' }
      ], { duration: 640, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
      coin.firstChild.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(360deg)' }], { duration: 640, easing: 'cubic-bezier(.6,0,.25,1)' });
      setTimeout(() => {
        root.classList.add('ps-landed');
        veil.remove();
      }, 660);
    }
    veil.addEventListener('pointerdown', land);
    later(2700, land);
  };
})();
