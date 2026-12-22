/* The gold orbit around the hourglass, plus fine gold dust behind it.
   The ring is drawn here (login-hourglass-noring.webp is the artwork without it) so the whole ring can
   drift very slightly while a bright light glides round it every 9 seconds and is mirrored on the floor. All coordinates are artwork pixels. */
(function () {
  const frame = document.querySelector('#login .login-art-frame');
  if (!frame) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IMG_W = 898, IMG_H = 1751, BOX = { x: 370, y: 260, w: 520, h: 700 }, RES = 2;
  const LAP = 9, TAIL = 300, LEAD = 30, STEPS = 90;

  // Traced over the painted ring: [segment, how visible it is]. 0 = passing behind the hourglass.
  const PARTS = [
    ['M728.3 494.7C765 503 809 524 809 556', 1],        // upper right
    ['M809 556C809 580 786 601 755 621.5', 1],           // right side, coming down
    ['M755 621.5C730 636 705 645 676.7 654', 1],         // lower right
    ['M676.7 654C650 662 622 667 595 668.5', .32],       // seen faintly through the lower glass
    ['M595 668.5C555 671 530 746 496.7 745.5', 0],       // behind the glass
    ['M496.7 745.5C466 745 436 732 436 710', 1],         // lower left
    ['M436 710C436 686 470 659 510 639', 1],             // left side, going up
    ['M510 639C540 625 570 616 601.7 611', .8],          // upper left
    ['M601.7 611C660 598 668 480 728.3 494.7', 0]        // behind the upper glass
  ];

  // Sample the whole closed loop at even distances, so the speed is perfectly steady.
  const NS = 'http://www.w3.org/2000/svg';
  const samples = [];
  let total = 0;
  PARTS.forEach(([d, vis]) => {
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d);
    const len = p.getTotalLength();
    for (let s = 0; s < len; s += 1) { const q = p.getPointAtLength(s); samples.push({ x: q.x, y: q.y, vis }); }
    total += len;
  });
  const N = samples.length;
  // Soften every visible/hidden boundary.
  const vis = samples.map((_, i) => {
    let sum = 0;
    for (let k = -12; k <= 12; k++) sum += samples[(i + k + N) % N].vis;
    return sum / 25;
  });

  // The ring's own axes: origin at its centre, u along its long side.
  const C = { x: 622, y: 628 }, TILT = -22.4 * Math.PI / 180;
  const local = samples.map(p => {
    const dx = p.x - C.x, dy = p.y - C.y;
    return { u: dx * Math.cos(TILT) + dy * Math.sin(TILT), v: -dx * Math.sin(TILT) + dy * Math.cos(TILT) };
  });
  // Where every point of the ring is at a given moment. The movement is clear but unhurried,
  // all sine-eased on one cycle: the eye reads depth and weight, not wobble.
  let now_pts = samples;
  // The hourglass says where it is (see sandflow.js); the ring turns, lifts and draws back with it.
  const REST = { angle: 0, lift: 0, size: 1, x: 632.5, y: 584 };
  let glass = REST;
  // A screen point as seen by the glass itself, for deciding what its frame hides.
  const onGlass = (x, y) => {
    const a = -glass.angle * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
    const dx = (x - glass.x) / glass.size, dy = (y - glass.y + glass.lift) / glass.size;
    return { x: glass.x + dx * cos - dy * sin, y: glass.y + dx * sin + dy * cos };
  };
  function pose(seconds) {
    const a = (seconds / LAP) * Math.PI * 2;
    const tilt = TILT + 5 * Math.PI / 180 * Math.sin(a);
    const open = 1 + .17 * Math.sin(a + Math.PI / 2);
    const wide = 1;
    const lift = 8 * Math.sin(a - .6);
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    const turn = glass.angle * Math.PI / 180, tc = Math.cos(turn), ts = Math.sin(turn);
    now_pts = local.map((q, i) => {
      const u = q.u * wide, v = q.v * open;
      const rx = u * cos - v * sin, ry = lift + u * sin + v * cos;
      // turned about the ring's own centre, so it keeps its place around the glass after a half turn
      const x = glass.x + (C.x + rx * tc - ry * ts - glass.x) * glass.size;
      const y = glass.y + (C.y + rx * ts + ry * tc - glass.y) * glass.size - glass.lift;
      const seen = onGlass(x, y);
      const pillar = Math.min(Math.abs(seen.x - 505.5), Math.abs(seen.x - 759));   // pass behind the pillars
      return { x, y, a: vis[i] * Math.min(1, Math.max(.06, (pillar - 6) / 5)) };
    });
  }

  // Gold dust drifting upward behind the hourglass.
  let seed = 23;
  const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const dust = Array.from({ length: 95 }, () => ({
    x: rnd(430, 850), y: rnd(0, 1), r: rnd(.7, 2.3), rise: rnd(.018, .05), sway: rnd(4, 16),
    phase: rnd(0, 6.28), blink: rnd(.8, 2.4), color: rnd(0, 1) > .5 ? '255,222,140' : '255,180,46'
  }));
  // 0 = hidden by solid gold (caps and pillars), part-visible through the glass, 1 = open background.
  const behind = ({ x, y }) => {
    if (x > 482 && x < 783 && ((y > 326 && y < 408) || (y > 790 && y < 845))) return 0;
    if ((Math.abs(x - 505.5) < 12 || Math.abs(x - 759) < 12) && y > 326 && y < 845) return 0;
    const half = y < 598 ? 22 + 96 * Math.sin(Math.min(1, Math.max(0, (598 - y) / 190)) * 2.2) : 22 + 96 * Math.sin(Math.min(1, Math.max(0, (y - 598) / 195)) * 2.2);
    if (y > 400 && y < 795 && Math.abs(x - 632) < half) return .22;
    return 1;
  };
  function drawDust(seconds) {
    dust.forEach(d => {
      const k = (d.y + seconds * d.rise) % 1;
      const y = 860 - k * 560;
      const x = d.x + Math.sin(seconds * .6 + d.phase) * d.sway;
      const edge = Math.min(1, k * 6, (1 - k) * 4);
      const a = edge * (.35 + .55 * (.5 + .5 * Math.sin(seconds * d.blink * 2 + d.phase))) * behind(onGlass(x, y));
      if (a < .02) return;
      g.fillStyle = 'rgba(' + d.color + ',' + (a * .2).toFixed(3) + ')';
      g.beginPath(); g.arc(x, y, d.r * 2.8, 0, 7); g.fill();
      g.fillStyle = 'rgba(' + d.color + ',' + a.toFixed(3) + ')';
      g.beginPath(); g.arc(x, y, d.r, 0, 7); g.fill();
    });
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'login-orbit'; canvas.setAttribute('aria-hidden', 'true');
  canvas.width = BOX.w * RES; canvas.height = BOX.h * RES;
  Object.assign(canvas.style, {
    left: (BOX.x / IMG_W * 100) + '%', top: (BOX.y / IMG_H * 100) + '%',
    width: (BOX.w / IMG_W * 100) + '%', height: (BOX.h / IMG_H * 100) + '%'
  });
  const g = canvas.getContext('2d');
  const at = i => ((Math.round(i) % N) + N) % N;

  function stroke(from, count, layers) {
    g.beginPath();
    for (let s = 0; s <= count + 1; s++) {
      const q = now_pts[at(from + Math.min(s, count))];
      s ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y);
    }
    layers.forEach(([color, width]) => { g.strokeStyle = color; g.lineWidth = width; g.stroke(); });
  }

  function draw(seconds) {
    const head = ((seconds % LAP) / LAP) * N;
    glass = window.hourglass || REST;
    pose(seconds);
    g.setTransform(RES, 0, 0, RES, -BOX.x * RES, -BOX.y * RES);
    g.clearRect(BOX.x, BOX.y, BOX.w, BOX.h);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'butt';
    if (!still) drawDust(seconds);

    // The ring: a fine gold line, slightly brighter on the side nearer the viewer.
    for (let i = 0; i < N; i += 5) {
      const q = now_pts[at(i + 2)];
      if (q.a < .01) continue;
      const near = .72 + .28 * Math.min(1, Math.max(0, (q.y - 540) / 180));
      const a = q.a * near;
      stroke(i, 5, [
        ['rgba(255,162,26,' + (a * .13).toFixed(3) + ')', 9],
        ['rgba(235,168,45,' + (a * .74).toFixed(3) + ')', 3.2]
      ]);
    }

    // One bright stretch of light with a long fading tail, clearly brighter than the ring it rides on.
    const step = (TAIL + LEAD) / STEPS;
    for (let n = 0; n < STEPS; n++) {
      const from = -TAIL + n * step, mid = from + step / 2;
      const k = mid <= 0 ? 1 + mid / TAIL : 1 - mid / LEAD;
      const ease = Math.max(0, k) * Math.max(0, k) * (3 - 2 * Math.max(0, k));
      const a = ease * now_pts[at(head + mid)].a;
      if (a < .01) continue;
      stroke(head + from, step, [
        ['rgba(255,180,48,' + (a * .3).toFixed(3) + ')', 15],
        ['rgba(255,244,205,' + a.toFixed(3) + ')', 5.2]
      ]);
    }
    // A soft point of light leads it, so the eye has something to follow.
    const lead = now_pts[at(head)];
    if (lead.a > .05) {
      const s = g.createRadialGradient(lead.x, lead.y, 0, lead.x, lead.y, 22);
      s.addColorStop(0, 'rgba(255,248,220,' + lead.a.toFixed(3) + ')');
      s.addColorStop(.22, 'rgba(255,206,96,' + (lead.a * .6).toFixed(3) + ')');
      s.addColorStop(1, 'rgba(255,160,20,0)');
      g.fillStyle = s; g.beginPath(); g.arc(lead.x, lead.y, 22, 0, 7); g.fill();
    }
    drawFloor(head);
  }

  // The floor is polished, so the travelling light leaves a soft pool beneath wherever it currently is.
  const FLOOR_Y = 866;
  function pool(x, y, rx, ry, alpha) {
    if (alpha < .005) return;
    g.save();
    g.translate(x, y); g.scale(rx, ry);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    s.addColorStop(0, 'rgba(255,205,96,' + alpha.toFixed(3) + ')');
    s.addColorStop(.45, 'rgba(240,160,30,' + (alpha * .45).toFixed(3) + ')');
    s.addColorStop(1, 'rgba(220,130,0,0)');
    g.fillStyle = s;
    g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
    g.restore();
  }
  function drawFloor(head) {
    // Sample along the lit stretch so the reflection slides smoothly and stretches with it.
    for (let n = -5; n <= 1; n++) {
      const q = now_pts[at(head + n * 34)];
      const weight = 1 - Math.abs(n + 1.5) / 5;
      const closeness = .45 + .55 * Math.min(1, Math.max(0, (q.y - 500) / 240));   // lower = nearer the floor
      const a = weight * closeness * (.35 + .65 * q.a);
      const y = FLOOR_Y + (q.y - 628) * .12;
      pool(q.x, y, 100, 16, a * .44);
      pool(q.x, y + 16, 10, 44, a * .3);           // short vertical streak, like the lamp reflections already there
    }
    // And a very faint mirror of the whole ring.
    for (let i = 0; i < N; i += 14) {
      const q = now_pts[at(i)];
      if (q.a > .4) pool(q.x, FLOOR_Y + 18 - (q.y - 628) * .16, 16, 3.8, .09 * q.a);
    }
  }

  let start = null;
  function tick(now) {
    requestAnimationFrame(tick);
    if (!canvas.offsetParent) return;
    if (start === null) start = now;
    draw((now - start) / 1000);
  }
  window.__orbit = { draw, samples, vis };
  if (still) { frame.append(canvas); frame.insertBefore(canvas, document.getElementById('loginAnimation').nextSibling); draw(0); return; }
  const art = document.getElementById('loginAnimation');
  frame.insertBefore(canvas, art.nextSibling);
  draw(0);
  requestAnimationFrame(tick);
})();
