/* Hourglass: the upper sand drains, a stream of grains falls and the lower pile builds up. When it has all
   run through, it waits a second, turns upside down, and the pour starts again.
   The hourglass is cut from login-hourglass-noring.webp and drawn on a canvas over a copy of that picture
   without it (login-hourglass-base.webp), using the picture's own pixel coordinates (898 x 1751). */
(function () {
  const frame = document.querySelector('#login .login-art-frame');
  const art = document.getElementById('loginAnimation');
  if (!frame || !art || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const IMG_W = 898, IMG_H = 1751, BOX = { x: 330, y: 225, w: 568, h: 705 }, RES = 1.5;
  const FILL_S = 15, TAIL_S = .55, WAIT_S = 1, SPIN_S = .8, START_S = .4;   // pour, last grains, pause, half turn, new stream reaching the floor
  const NECK = { x: 632.5, y: 592 }, BED_Y = 792, APEX_FULL = 704;

  const canvas = document.createElement('canvas');
  canvas.className = 'login-sand'; canvas.setAttribute('aria-hidden', 'true');
  canvas.width = BOX.w * RES; canvas.height = BOX.h * RES;
  Object.assign(canvas.style, {
    left: (BOX.x / IMG_W * 100) + '%', top: (BOX.y / IMG_H * 100) + '%',
    width: (BOX.w / IMG_W * 100) + '%', height: (BOX.h / IMG_H * 100) + '%'
  });
  const screen = canvas.getContext('2d');
  let g = screen;                                       // whichever surface is being painted
  // The glass as it looks empty-handed, to be cut out and turned.
  const glassArt = new Image();
  glassArt.src = 'login-hourglass-noring.webp';
  const base = new Image();
  base.src = 'login-hourglass-base.webp';

  const upper = new Path2D('M548 497C556 484 590 478 640 475C690 472 722 474 728 481C722 504 705 524 688 539C668 556 648 568 640 593L626 593C619 570 598 556 578 539C564 527 552 512 548 497Z');
  // Same shape with a taller top, so the emptied glass can fade in above the old sand line.
  const bulb = new Path2D('M560 462C592 453 688 451 718 461C727 468 730 474 728 481C722 504 705 524 688 539C668 556 648 568 640 593L626 593C619 570 598 556 578 539C564 527 552 512 548 497C548 484 552 470 560 462Z');

  let seed = 11;
  const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  // Sand reads as sand when grains are tiny, many, angular, matte and differently shaded.
  const TONES = ['#ffe6a0', '#ffd05a', '#f2ac22', '#d98a0e', '#b46c06'];
  const tone = () => TONES[Math.floor(rnd(0, TONES.length - .001))];
  const make = (n, fn) => Array.from({ length: n }, (_, i) => Object.assign({ off: rnd(0, 1), c: tone(), s: rnd(.8, 1.9) }, fn(i)));
  // bell-shaped spread: most grains hug the centre of the stream, a few stray
  const spread = () => (rnd(-1, 1) + rnd(-1, 1) + rnd(-1, 1)) / 3;
  const falling = make(520, () => ({ speed: rnd(1.3, 1.65), x: spread() }));
  const hops = make(70, i => ({ speed: rnd(1.8, 3), side: i % 2 ? 1 : -1, reach: rnd(2, 19), lift: rnd(.5, 5), s: rnd(.7, 1.5) }));
  const rolls = make(150, i => ({ speed: rnd(.3, .75), side: i % 2 ? 1 : -1, reach: rnd(18, 92), jit: rnd(-1.6, 2.6), s: rnd(.8, 1.7) }));

  function drawUpper(p) {
    // The surface sinks and dips toward the neck as sand leaves.
    const left = Math.pow(1 - p, .6);                   // height of sand still up there, 1 to 0
    const edge = 602 - 118 * left, dip = (4 + 22 * p) * Math.min(1, (1 - p) * 8);
    g.save(); g.clip(bulb);
    // Emptied glass: the same near-black as the clear glass above, feathered so no outline shows,
    // with only a faint warm reflection just over the sand.
    const empty = new Path2D();
    empty.moveTo(520, 430); empty.lineTo(760, 430); empty.lineTo(760, edge);
    empty.quadraticCurveTo(636, edge - 12 * left, 520, edge + 2); empty.closePath();
    const glass = g.createLinearGradient(0, 455, 0, edge + 2);
    const at = y => Math.min(1, Math.max(0, (y - 455) / (edge + 2 - 455)));
    glass.addColorStop(0, 'rgba(18,10,1,0)'); glass.addColorStop(at(476), 'rgba(18,10,1,1)');
    glass.addColorStop(at(492), 'rgba(9,5,1,1)');
    // the warm glow the sand throws on the glass goes out with the sand
    const warm = Math.min(1, left * 2.5);
    glass.addColorStop(1, 'rgba(' + Math.round(9 + 37 * warm) + ',' + Math.round(5 + 22 * warm) + ',' + Math.round(1 + warm) + ',1)');
    g.fillStyle = glass; g.fill(empty);
    // Glass highlights on the two walls.
    g.lineCap = 'round';
    [[9, .07], [4, .16]].forEach(([width, alpha]) => {
      g.strokeStyle = 'rgba(255,214,140,' + alpha + ')'; g.lineWidth = width;
      g.beginPath(); g.moveTo(553, 484); g.quadraticCurveTo(561, 510, 580, 530); g.stroke();
      g.beginPath(); g.moveTo(722, 480); g.quadraticCurveTo(714, 508, 696, 528); g.stroke();
    });
    if (p >= 1) { g.restore(); return; }                // all gone: no surface left to draw
    // The visible top face of the sand, a shallow funnel.
    const face = new Path2D();
    face.moveTo(520, edge + 2); face.quadraticCurveTo(636, edge - 14, 760, edge);
    face.quadraticCurveTo(636, edge + dip + 12, 520, edge + 2); face.closePath();
    const top = g.createLinearGradient(0, edge - 8, 0, edge + dip);
    top.addColorStop(0, '#c97d0c'); top.addColorStop(.55, '#f0a818'); top.addColorStop(1, '#ffd35e');
    g.fillStyle = top; g.fill(face);
    g.fillStyle = 'rgba(255,236,160,.75)';
    for (let i = 0; i < 40; i++) {
      const u = (i * .618) % 1, v = (i * .377) % 1;
      g.fillRect(560 + u * 150, edge - 5 + v * (dip * .6 + 4), 1.4, 1.4);
    }
    g.restore();
  }

  // Everything in the lower chamber, floor bed included, builds up from nothing.
  const mound = new Path2D('M516 771C535 757 560 749 575 742C586 737 592 732 600 726L622 707Q632 696 643 707L666 726C675 733 682 738 692 742C708 749 732 757 750 771Q730 792 633 794Q536 792 516 771Z');

  function drawLower(p) {
    const s = 1 - Math.pow(1 - p, 1.5);
    if (s > .004) {
      g.save();
      g.translate(0, BED_Y); g.scale(1, s); g.translate(0, -BED_Y);
      g.clip(mound);
      g.drawImage(glassArt, 510, 620, 260, 180, 510, 620, 260, 180);
      g.restore();
    }
    return BED_Y - (BED_Y - APEX_FULL) * s;
  }

  function grain(x, y, size, color) {
    g.fillStyle = color;
    g.fillRect(x - size / 2, y - size / 2, size, size);
  }

  function drawStream(t, apex, strength, gone = 0, reach = 1) {
    const drop = apex - NECK.y;
    const slope = (BED_Y - apex) / 155;          // how steep the mound's sides are right now
    g.save();
    if (reach < 1) {                             // a new pour: the first grains are still on their way down
      g.beginPath();
      g.rect(BOX.x, NECK.y - 6, BOX.w, (apex - NECK.y + 14) * reach * reach);
      g.clip();
    }
    if (gone > 0) {                              // nothing left above: only what is already falling
      g.beginPath();
      g.rect(BOX.x, NECK.y - 6 + (apex - NECK.y + 8) * gone * gone, BOX.w, 260);
      g.clip();
    }
    // A thin solid thread underneath keeps the flow continuous.
    const line = g.createLinearGradient(0, NECK.y, 0, apex);
    line.addColorStop(0, 'rgba(255,214,110,.95)'); line.addColorStop(1, 'rgba(232,156,22,.6)');
    g.globalAlpha = strength; g.strokeStyle = line; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(NECK.x, NECK.y - 4); g.lineTo(NECK.x, apex + 1); g.stroke();
    falling.forEach(d => {
      const k = (d.off + t * d.speed) % 1;
      const y = NECK.y + drop * (.25 * k + .75 * k * k);     // gravity
      const x = NECK.x + d.x * (2.2 + 6.5 * k * k);          // stream loosens as it falls
      grain(x, y, d.s, d.c);
    });
    // On landing, grains barely hop: sand has no splash.
    hops.forEach(d => {
      const k = (d.off + t * d.speed) % 1;
      g.globalAlpha = strength * (1 - k);
      grain(NECK.x + d.side * d.reach * k, apex + d.reach * slope * k - d.lift * 4 * k * (1 - k), d.s, d.c);
    });
    // Then they trickle down the sides of the mound, slowing until they settle.
    rolls.forEach(d => {
      const k = (d.off + t * d.speed) % 1;
      const run = d.reach * (1 - (1 - k) * (1 - k));
      g.globalAlpha = strength * Math.min(1, (1 - k) * 2.2);
      grain(NECK.x + d.side * run, apex + run * slope + d.jit, d.s, d.c);
    });
    g.restore();
  }

  function scene(p, t, strength, gone, reach) {
    if (p < 1) {                                 // the sand still waiting upstairs
      g.save(); g.clip(upper); g.drawImage(glassArt, 540, 470, 200, 130, 540, 470, 200, 130); g.restore();
      drawUpper(p);
    }
    drawStream(t, drawLower(p), strength, gone, reach);
  }

  /* ---- the hourglass as one object ----
     One empty glass whose bottom half is its top half turned round, so upside down it is exactly the
     same picture. It flips as a single solid thing, with no second picture to blend in, and the sand
     inside it is moved by "gravity". */
  const CX = NECK.x, NY = 590, DY = -6;                       // the neck, and a nudge so it still sits on the table
  const SPRITE = { x: CX - 155, y: 318, w: 310, h: 2 * (NY - 318) };
  const surface = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w * RES; c.height = h * RES;
    return c;
  };
  const near = surface(SPRITE.w, SPRITE.h), empty = surface(SPRITE.w, SPRITE.h);
  const pileSkin = surface(234, 90), topSkin = surface(180, 109);

  let cut = false;
  function cutOut() {
    const half = surface(SPRITE.w, NY - SPRITE.y);
    g = half.getContext('2d');
    g.setTransform(RES, 0, 0, RES, -SPRITE.x * RES, -SPRITE.y * RES);
    g.clip(new Path2D('M482 352C482 318 783 318 783 352L783 600L482 600Z'));
    g.drawImage(glassArt, 0, 0, IMG_W, IMG_H);
    drawUpper(1);                                             // take the sand out
    g = screen;
    const e = empty.getContext('2d'), h = half.height;
    e.drawImage(half, 0, 0);
    e.translate(empty.width, empty.height); e.rotate(Math.PI);
    e.drawImage(half, 0, 0, half.width, h);
    // the painted sand, kept as the look of the sand while it is on the move
    [[pileSkin, 516, 704, 234, 90], [topSkin, 548, 484, 180, 109]].forEach(([skin, x, y, w, ht]) => {
      const k = skin.getContext('2d');
      k.fillStyle = '#e9a11c'; k.fillRect(0, 0, skin.width, skin.height);
      k.setTransform(RES, 0, 0, RES, -x * RES, -y * RES);
      k.clip(skin === pileSkin ? mound : upper);
      k.drawImage(glassArt, 0, 0, IMG_W, IMG_H);
    });
    cut = true;
  }

  // Paint the standing hourglass (frame, glass and sand) onto its own surface.
  function paint(p, t, strength, gone, reach) {
    g = near.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, near.width, near.height);
    g.drawImage(empty, 0, 0);
    g.setTransform(RES, 0, 0, RES, -SPRITE.x * RES, -SPRITE.y * RES);
    scene(p, t, strength, gone, reach);
    g = screen;
  }

  // The inside of the chamber that starts at the bottom, as points around the neck.
  const chamber = (() => {
    const upperHalf = [
      [[640, 593], [648, 568], [668, 556], [688, 539]], [[688, 539], [705, 524], [722, 504], [728, 481]],
      [[728, 481], [735, 470], [748, 455], [750, 430]], [[750, 430], [752, 398], [690, 388], [633, 388]],
      [[633, 388], [580, 388], [520, 398], [520, 430]], [[520, 430], [522, 455], [540, 465], [548, 497]],
      [[548, 497], [552, 512], [564, 527], [578, 539]], [[578, 539], [598, 556], [619, 570], [626, 593]]];
    const points = [];
    upperHalf.forEach(([a, b, c, d]) => {
      for (let i = 0; i < 8; i++) {
        const k = i / 8, m = 1 - k;
        const at = n => m * m * m * a[n] + 3 * m * m * k * b[n] + 3 * m * k * k * c[n] + k * k * k * d[n];
        points.push([CX - at(0), NY - at(1)]);                // turned half way round
      }
    });
    return points;
  })();
  const chamberPath = new Path2D('M' + chamber.map(p => p.join(' ')).join('L') + 'Z');

  // Turn the chamber by `a` and keep what lies below the level `h`.
  function below(a, h) {
    const sin = Math.sin(a), cos = Math.cos(a);
    const turned = chamber.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
    const kept = [];
    turned.forEach((p, i) => {
      const q = turned[(i + 1) % turned.length];
      if (p[1] >= h) kept.push(p);
      if ((p[1] >= h) !== (q[1] >= h)) kept.push([p[0] + (q[0] - p[0]) * (h - p[1]) / (q[1] - p[1]), h]);
    });
    return kept;
  }
  const area = pts => Math.abs(pts.reduce((sum, p, i) => {
    const q = pts[(i + 1) % pts.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0)) / 2;
  const START_AREA = area(below(0, 752 - NY)), END_AREA = area(below(Math.PI, 484 - NY));

  // The sand on the move: it keeps its amount and a level top while the glass turns around it.
  function loose(angle) {
    const a = angle * Math.PI / 180, want = START_AREA + (END_AREA - START_AREA) * angle / 180;
    let lo = -260, hi = 260;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (area(below(a, mid)) > want) lo = mid; else hi = mid;
    }
    // at the start it is still the heap that landed there, which slumps as the glass tips
    const heap = Math.pow(Math.max(0, 1 - angle / 45), 2);
    const level = lo + (771 - NY - lo) * heap, peak = level - 67 * heap;
    const pts = below(a, peak);
    if (!pts.length) return;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), bottom = Math.max(...ys);
    const middle = heap > .01 ? 0 : (left + right) / 2;

    const c = screen;
    c.save();                                                 // already turned with the glass
    c.clip(chamberPath);
    c.rotate(-a);                                             // from here on, down is down
    c.beginPath();
    c.moveTo(-320, level); c.lineTo(middle - 117, level); c.lineTo(middle, peak);
    c.lineTo(middle + 117, level); c.lineTo(320, level); c.lineTo(320, 320); c.lineTo(-320, 320);
    c.closePath(); c.clip();
    const top = heap > .01 ? peak : level;
    c.drawImage(angle < 90 ? pileSkin : topSkin, left, top, right - left, bottom - top);
    c.restore();
  }

  // One smooth swing: eases off the table and eases back onto it.
  const swing = k => (1 - Math.cos(Math.PI * k)) / 2;

  // Angle counts every half turn made so far; it is lifted, and held further back while sideways.
  function pose(k, turns) {
    const angle = 180 * swing(k);
    return { angle: 180 * turns + angle, lift: 48 * Math.pow(Math.sin(Math.PI * k), 2),
      size: 1 - .2 * Math.pow(Math.sin(angle * Math.PI / 180), 2), x: CX, y: NY + DY };
  }

  function flip(k) {
    const { lift, size } = pose(k, 0), angle = 180 * swing(k);
    const c = screen;
    c.save();                                                 // the light on the table fades while it is off it
    c.translate(CX, 872); c.scale(1, .26);
    const shade = c.createRadialGradient(0, 0, 20, 0, 0, 210);
    shade.addColorStop(0, 'rgba(0,0,0,' + (.8 * lift / 48) + ')'); shade.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = shade; c.fillRect(-220, -220, 440, 440);
    c.restore();
    c.save();
    c.translate(CX, NY + DY - lift);
    c.rotate(angle * Math.PI / 180);
    c.scale(size, size);
    c.drawImage(empty, SPRITE.x - CX, SPRITE.y - NY, SPRITE.w, SPRITE.h);
    loose(angle);
    c.restore();
  }

  function frameAt(t) {
    if (!cut) cutOut();
    const full = FILL_S + WAIT_S, period = full + SPIN_S, c = t % period;
    screen.setTransform(RES, 0, 0, RES, -BOX.x * RES, -BOX.y * RES);
    screen.clearRect(BOX.x, BOX.y, BOX.w, BOX.h);
    // where the glass is, for the orbit ring to move with it
    const k = Math.max(0, c - full) / SPIN_S;
    window.hourglass = pose(k, Math.floor(t / period));
    if (c >= full) { flip(k); return; }
    // pouring, then the last grains drop and it rests, empty on top
    const gone = Math.min(1, Math.max(0, (c - FILL_S) / TAIL_S));
    const reach = t < period ? 1 : Math.min(1, c / START_S);      // after a turn the stream starts from the neck
    paint(Math.min(1, c / FILL_S), t, gone < 1 ? 1 : 0, gone, reach);
    screen.drawImage(near, SPRITE.x, SPRITE.y + DY, SPRITE.w, SPRITE.h);
  }

  // The sand keeps its own clock, so it can run faster while the sign-in slider is being pulled:
  // the further the knob travels, the quicker the grains fall.
  const slide = document.getElementById('loginSubmit');
  let sim = 0, last = null, rate = 1, swapped = false;
  function tick(now) {
    requestAnimationFrame(tick);
    if (!canvas.offsetParent || !glassArt.complete || !glassArt.naturalWidth || !base.complete || !base.naturalWidth) { last = null; return; }
    if (last === null) last = now;
    const dt = Math.min(.1, (now - last) / 1000);
    last = now;
    const pulled = slide ? Math.min(1, Math.max(0, parseFloat(slide.style.getPropertyValue('--p')) || 0)) : 0;
    rate += ((1 + 5 * pulled) - rate) * Math.min(1, dt * 5);
    sim += dt * rate;
    frameAt(sim);
    // only once the glass is being drawn is the painted one taken away
    if (!swapped) { swapped = true; art.src = base.src; }
  }
  window.__sandSeek = s => { sim = s; };
  window.__sandRate = () => rate;
  window.__sandFrame = frameAt;
  frame.insertBefore(canvas, art.nextSibling);
  requestAnimationFrame(tick);
})();
