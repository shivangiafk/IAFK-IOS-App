/* Empty cart: the cart rests in light, the way the hourglass does on the sign-in screen.
   Everything moves on slow sine curves that share one clock, so the motion reads as weight and air, not as a loop:
   the cart drifts, turns a hair and breathes; two rings of light tilt, open and lift in answer to it; a bright light
   with a long tail glides round each ring, passing behind the cart and in front of it; a soft pool of light follows it on
   the floor; fine gold dust rises behind. The picture of the cart is cart-only.webp, the rings are drawn here.
   All coordinates are artwork pixels of a 941 x 602 box. */
(function () {
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2, N = 200;
  // Two looks share this engine. 'comet': fine lines of light with a bright head (the cart). 'dust': rings made of gold
  // dust that thickens and glows round a travelling head (the bookmark).
  const LOOKS = {
    cart: {
      W: 941, H: 602, CX: 470, CY: 288, TILT: -18 * Math.PI / 180, RX: 392, RY: 160, FLOOR: 512, style: 'comet', stars: 70,
      RINGS: [{ k: 1, lap: 9, phase: 0, w: 1 }, { k: .87, lap: 12.5, phase: 2.4, w: .8 }]
    },
    watch: {
      W: 941, H: 635, CX: 482, CY: 322, TILT: -27 * Math.PI / 180, RX: 338, RY: 128, FLOOR: 0, style: 'dust', stars: 30,
      RINGS: [{ k: 1, lap: 10, phase: 0, w: 1 }, { k: .9, lap: 13.5, phase: 3.1, w: .7 }]
    },
    cartcoin: {
      W: 941, H: 635, CX: 482, CY: 322, TILT: -27 * Math.PI / 180, RX: 338, RY: 128, FLOOR: 0, style: 'dust', stars: 30, coin: 'cart-coin.webp',
      RINGS: [{ k: 1, lap: 10, phase: 0, w: 1 }, { k: .92, lap: 10, phase: Math.PI, w: .8 }]
    }
  };
  const coinImg = {};

  let seed = 11;
  const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const makeStars = (n, big) => Array.from({ length: n }, () => ({
    x: rnd(120, 830), y: rnd(0, 1), r: big ? rnd(2.4, 6.5) : rnd(1.4, 4.2), rise: rnd(.012, .036), sway: rnd(6, 26),
    phase: rnd(0, TAU), blink: rnd(.7, 2), color: rnd(0, 1) > .5 ? '255,222,140' : '255,180,46'
  }));
  // The ring made of dust: every grain has a fixed place round the ring, a small sideways scatter, a size and a twinkle.
  const makeGrains = n => Array.from({ length: n }, () => {
    const g1 = rnd(-1, 1) + rnd(-1, 1) + rnd(-1, 1);
    return { th: rnd(0, TAU), off: g1 * .022, r: rnd(.9, 2.6), tw: rnd(.6, 1.8), ph: rnd(0, TAU), bright: rnd(0, 1) > .86 };
  });

  window.cartFlow = function (stage, look) {
    const L = LOOKS[look || 'cart'], W = L.W, H = L.H, CX = L.CX, CY = L.CY, TILT = L.TILT, RX = L.RX, RY = L.RY, FLOOR = L.FLOOR, RINGS = L.RINGS;
    const dust = makeStars(L.stars, L.style === 'dust');
    const grains = RINGS.map(() => makeGrains(620));
    let coin = null; if (L.coin) { coin = coinImg[L.coin] || (coinImg[L.coin] = new Image()); if (!coin.src) coin.src = L.coin; }
    const back = stage.querySelector('.cart-fx-back'), front = stage.querySelector('.cart-fx-front');
    const body = stage.querySelector('.cart-body'), glow = stage.querySelector('.cart-art-glow');
    if (!back || !front || !body || !back.getContext) return;
    const gb = back.getContext('2d'), gf = front.getContext('2d');
    let scale = 1;
    const fit = () => {
      const box = stage.getBoundingClientRect();
      scale = Math.min(2, window.devicePixelRatio || 1) * (box.width / W || .4);
      [back, front].forEach(c => { c.width = Math.round(W * scale); c.height = Math.round(H * scale); });
    };
    fit();

    // The cart's own movement; the rings read it so they stay with it.
    const cartPose = s => {
      const a = s / 6.2 * TAU;
      return { y: 7 * Math.sin(a) + 2 * Math.sin(a * 2 + .8), x: 3 * Math.sin(a * .5 + 1), r: 1.1 * Math.sin(a + .7), s: 1 + .007 * Math.sin(a * 2), g: .5 + .5 * Math.sin(a - .4) };
    };

    // One point of a ring at angle th, in artwork pixels.
    const pt = (ring, th, ctx) => {
      const u = RX * ring.k * Math.cos(th), v = RY * ring.k * ctx.open * Math.sin(th);
      const c = Math.cos(ctx.tilt), s = Math.sin(ctx.tilt);
      return { x: CX + ctx.dx + u * c - v * s, y: CY + ctx.lift + u * s + v * c };
    };

    function draw(s) {
      const cp = cartPose(s);
      body.style.transform = 'translate(' + (cp.x / W * 100).toFixed(3) + '%,' + (cp.y / H * 100).toFixed(3) + '%) rotate(' + cp.r.toFixed(3) + 'deg) scale(' + cp.s.toFixed(4) + ')';
      if (glow) glow.style.opacity = (.18 + .5 * cp.g).toFixed(3);

      [[gb, false], [gf, true]].forEach(([g, near]) => {
        g.setTransform(scale, 0, 0, scale, 0, 0);
        g.clearRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter';
        g.lineCap = 'round'; g.lineJoin = 'round';
        if (!near) drawDust(g, s);
        RINGS.forEach(ring => drawRing(g, ring, s, near, cp));
      });
      if (FLOOR) drawFloor(gb, s, cp);
    }

    function drawRing(g, ring, s, near, cp) {
      const a = s / (ring.lap * 1.05) * TAU + ring.phase;
      const ctx = {
        tilt: TILT + 5 * Math.PI / 180 * Math.sin(a),
        open: 1 + .15 * Math.sin(a + Math.PI / 2),
        lift: 7 * Math.sin(a - .6) - cp.y * .45,
        dx: 6 * Math.sin(a * .7) - cp.x * .5
      };
      // Which half is drawn here: the lower half (sin > 0) is the side nearer the viewer and passes over the cart.
      const inHalf = th => (Math.sin(th) > 0) === near;
      const fade = th => {                                         // soften the seam where the ring crosses its far corners
        const d = Math.abs(Math.sin(th));
        return Math.min(1, d * 5);
      };
      if (L.style === 'dust') { drawDustRing(g, ring, s, near, ctx, inHalf, fade); return; }
      // the ring itself: a fine line with a faint wider halo, a little brighter nearer the viewer
      for (let i = 0; i < N; i++) {
        const t0 = i / N * TAU, t1 = (i + 1) / N * TAU, tm = (t0 + t1) / 2;
        if (!inHalf(tm)) continue;
        const p = pt(ring, t0, ctx), q = pt(ring, t1, ctx);
        const depth = .55 + .45 * (.5 + .5 * Math.sin(tm));
        const al = fade(tm) * depth * ring.w;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y);
        g.strokeStyle = 'rgba(255,162,26,' + (al * .10).toFixed(3) + ')'; g.lineWidth = 13; g.stroke();
        g.strokeStyle = 'rgba(240,172,48,' + (al * .62).toFixed(3) + ')'; g.lineWidth = 3.4; g.stroke();
      }
      // the travelling light: a long soft tail and a bright head
      const head = (s / ring.lap) * TAU + ring.phase, TAIL = 1.5, LEAD = .1, STEPS = 70;
      for (let n = 0; n < STEPS; n++) {
        const from = -TAIL + n * (TAIL + LEAD) / STEPS, step = (TAIL + LEAD) / STEPS, mid = from + step / 2;
        const k = mid <= 0 ? 1 + mid / TAIL : 1 - mid / LEAD, e = Math.max(0, k);
        const ease = e * e * (3 - 2 * e);
        const th = head + mid;
        if (!inHalf(th)) continue;
        const depth = .5 + .5 * (.5 + .5 * Math.sin(th));
        const al = ease * depth * fade(th) * ring.w;
        if (al < .01) continue;
        const p = pt(ring, head + from, ctx), q = pt(ring, head + from + step * 1.15, ctx);
        const wide = 1 + .5 * Math.max(0, Math.sin(th));
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y);
        g.strokeStyle = 'rgba(255,180,48,' + (al * .28).toFixed(3) + ')'; g.lineWidth = 26 * wide; g.stroke();
        g.strokeStyle = 'rgba(255,244,205,' + al.toFixed(3) + ')'; g.lineWidth = 6.4 * wide; g.stroke();
      }
      // the soft point of light that leads it
      if (inHalf(head)) {
        const l = pt(ring, head, ctx), al = (.55 + .45 * Math.sin(head)) * fade(head) * ring.w, r = 38 + 18 * Math.max(0, Math.sin(head));
        const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
        gr.addColorStop(0, 'rgba(255,248,220,' + al.toFixed(3) + ')');
        gr.addColorStop(.22, 'rgba(255,206,96,' + (al * .6).toFixed(3) + ')');
        gr.addColorStop(1, 'rgba(255,160,20,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(l.x, l.y, r, 0, 7); g.fill();
      }
    }

    // A ring of gold dust: grains everywhere, fewer and dimmer far from the head, thick and bright in the long tail behind it.
    function drawDustRing(g, ring, s, near, ctx, inHalf, fade) {
      const gr = grains[RINGS.indexOf(ring)], head = ((s / ring.lap) * TAU + ring.phase) % TAU;
      gr.forEach(p => {
        if (!inHalf(p.th)) return;
        let d = (head - p.th) % TAU; if (d < 0) d += TAU;                     // how far behind the head this grain is (radians)
        const tail = d < 2.6 ? Math.pow(1 - d / 2.6, 1.6) : 0;
        const lead = d > TAU - .08 ? 1 - (TAU - d) / .08 : 0;
        const tw = .6 + .4 * Math.sin(s * p.tw * 2 + p.ph);
        const depth = .5 + .5 * (.5 + .5 * Math.sin(p.th));
        const base = .22 + (p.bright ? .3 : 0);
        const a = Math.min(1, (base + tail * .95 + lead) * tw) * depth * fade(p.th) * ring.w;
        if (a < .03) return;
        const q = pt({ k: ring.k * (1 + p.off) }, p.th, ctx), r = p.r * (1 + tail * .7) * (.85 + .3 * Math.max(0, Math.sin(p.th)));
        if (tail > .35 || p.bright) { g.fillStyle = 'rgba(255,170,30,' + (a * .16).toFixed(3) + ')'; g.beginPath(); g.arc(q.x, q.y, r * 3.2, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,' + (214 + tail * 30 | 0) + ',' + (110 + tail * 110 | 0) + ',' + a.toFixed(3) + ')';
        g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill();
      });
      if (!inHalf(head)) return;
      if (coin && coin.complete && coin.naturalWidth) {                     // a gold coin rides at the head of the ring, smaller when far
        const l0 = pt(ring, head, ctx), dep = .72 + .38 * Math.max(0, Math.sin(head)) + .1 * Math.sin(head), sz = 112 * dep, ca = fade(head);
        g.globalCompositeOperation = "source-over"; g.globalAlpha = Math.min(1, ca * (.55 + .45 * (.5 + .5 * Math.sin(head))));
        g.drawImage(coin, l0.x - sz / 2, l0.y - sz / 2, sz, sz); g.globalAlpha = 1; return;
      }
      const l = pt(ring, head, ctx), al = (.5 + .5 * Math.sin(head)) * fade(head) * ring.w, rr = 30 + 14 * Math.max(0, Math.sin(head));
      const rg = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, rr);
      rg.addColorStop(0, 'rgba(255,248,220,' + al.toFixed(3) + ')'); rg.addColorStop(.25, 'rgba(255,206,96,' + (al * .55).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(255,160,20,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(l.x, l.y, rr, 0, 7); g.fill();
    }

    // Gold dust drifting up behind the cart.
    function drawDust(g, s) {
      dust.forEach(d => {
        const k = (d.y + s * d.rise) % 1;
        const y = (H - 40) - k * (H - 80), x = d.x + Math.sin(s * .55 + d.phase) * d.sway;
        const edge = Math.min(1, k * 6, (1 - k) * 4);
        const a = edge * (.3 + .6 * (.5 + .5 * Math.sin(s * d.blink * 2 + d.phase)));
        if (a < .02) return;
        g.fillStyle = 'rgba(' + d.color + ',' + (a * .2).toFixed(3) + ')';
        g.beginPath(); g.arc(x, y, d.r * 2.8, 0, 7); g.fill();
        g.fillStyle = 'rgba(' + d.color + ',' + a.toFixed(3) + ')';
        g.beginPath(); g.arc(x, y, d.r, 0, 7); g.fill();
      });
    }

    // The floor is polished: the light leaves a soft pool beneath wherever it is on the near side.
    function pool(g, x, y, rx, ry, al) {
      if (al < .005) return;
      g.save(); g.translate(x, y); g.scale(rx, ry);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, 'rgba(255,205,96,' + al.toFixed(3) + ')');
      gr.addColorStop(.45, 'rgba(240,160,30,' + (al * .45).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(220,130,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
    }
    function drawFloor(g, s, cp) {
      g.globalCompositeOperation = 'lighter';
      RINGS.forEach(ring => {
        const a = s / (ring.lap * 1.05) * TAU + ring.phase, head = (s / ring.lap) * TAU + ring.phase;
        const open = 1 + .15 * Math.sin(a + Math.PI / 2), tilt = TILT + 5 * Math.PI / 180 * Math.sin(a);
        for (let n = -4; n <= 0; n++) {
          const th = head + n * .12, near = Math.max(0, Math.sin(th));
          if (near < .05) continue;
          const u = RX * ring.k * Math.cos(th), v = RY * ring.k * open * Math.sin(th);
          const x = CX + u * Math.cos(tilt) - v * Math.sin(tilt) - cp.x * .5;
          const w = (1 - Math.abs(n + 1.5) / 4.5) * near * ring.w;
          pool(g, x, FLOOR + (1 - near) * 10, 120, 16, w * .3);
        }
      });
    }

    if (still()) { draw(2.4); return; }
    let raf = 0, t0 = performance.now();
    const loop = now => {
      if (!stage.isConnected) return;
      if (!document.hidden && stage.offsetParent) draw((now - t0) / 1000 + 1.2);   // nothing is drawn while the cart screen is closed
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
  };

  // The empty watchlist illustration: the gold bookmark with a ring of dust round it, same engine as the empty cart.
  window.watchArt = function () { return artStage('wl-art', 'watch-only.webp', 'watch'); };
  // No paused SIPs: the SIP calendar with its pause medallion, a gold coin circling it.
  window.pausedArt = function () { return artStage('sip-paused-art', 'paused-art.svg', 'cartcoin'); };
  function artStage(className, src, look) {
    const stage = document.createElement('div');
    stage.className = className;
    stage.setAttribute('aria-hidden', 'true');
    const img = cls => '<img class="' + cls + '" src="' + src + '" alt="" draggable="false">';
    stage.innerHTML = '<canvas class="cart-fx cart-fx-back"></canvas>' +
      '<div class="cart-body">' + img('cart-art-base') + img('cart-art-glow') + '<div class="cart-art-sheen"></div></div>' +
      '<canvas class="cart-fx cart-fx-front"></canvas>';
    requestAnimationFrame(() => window.cartFlow(stage, look));
    return stage;
  }
})();
