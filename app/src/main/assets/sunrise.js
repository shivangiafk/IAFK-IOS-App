/* Gentle life for the SIP calculator sunrise: the sun's glow breathes, the golden waves swell slowly,
   and a soft glint travels along the front wave. Drawn on a canvas over the artwork; the plain image
   stays for anyone who has asked their phone for less motion. */
(function () {
  const W = 887, H = 306, STEP = 2;
  const SUN = { x: 669, y: 190, r: 172 };
  // Top edge of the front wave, in artwork pixels. Everything below it moves; the sun above stays put.
  const CREST = [[0, 250], [120, 262], [260, 244], [380, 222], [480, 192], [560, 188], [620, 180], [700, 152], [790, 140], [887, 128]];
  function crest(x) {
    for (let i = 1; i < CREST.length; i++) {
      const [x1, y1] = CREST[i - 1], [x2, y2] = CREST[i];
      if (x <= x2) return y1 + (y2 - y1) * (x - x1) / (x2 - x1);
    }
    return CREST[CREST.length - 1][1];
  }

  function draw(ctx, img, t) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += STEP) {
      const w = Math.min(STEP, W - x);
      // two slow swells moving at different speeds, fading out at both edges
      const edge = Math.min(1, x / 90, (W - x) / 60);
      const dy = edge * (4.2 * Math.sin(x / 88 - t * .95) + 1.8 * Math.sin(x / 41 - t * .6 + 2));
      const b = Math.round(crest(x)) - 6, a = b - 34;
      ctx.drawImage(img, x, 0, w, a, x, 0, w, a);                       // sky and sun: still
      ctx.drawImage(img, x, a, w, b - a, x, a, w, b - a + dy);          // a soft band that stretches
      ctx.drawImage(img, x, b, w, H - b, x, b + dy, w, H - b);          // the waves
    }
    ctx.globalCompositeOperation = 'lighter';
    // One slow pulse every four seconds, from a calm glow to a bright one.
    const breath = .5 - .5 * Math.cos(t * Math.PI * 2 / 4);
    const spot = (x, y, r, stops, squash = 1) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, squash);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      stops.forEach(([at, colour]) => g.addColorStop(at, colour));
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    };
    // the face of the sun lights up from the top
    spot(SUN.x, SUN.y - 118, 150, [[0, 'rgba(255,184,58,' + (.06 + .34 * breath) + ')'], [.55, 'rgba(255,160,30,' + (.02 + .14 * breath) + ')'], [1, 'rgba(255,150,20,0)']], .8);
    // corona spreading out beyond the rim, fading towards the horizon
    const fade = alpha => {
      const g = ctx.createLinearGradient(0, SUN.y - SUN.r, 0, SUN.y - 20);
      g.addColorStop(0, 'rgba(255,208,100,' + alpha + ')');
      g.addColorStop(.45, 'rgba(255,190,70,' + alpha * .6 + ')');
      g.addColorStop(1, 'rgba(255,170,40,0)');
      return g;
    };
    const arc = (width, alpha, blur) => {
      ctx.strokeStyle = fade(alpha);
      ctx.lineWidth = width;
      ctx.shadowColor = 'rgba(255,186,60,' + alpha + ')';
      ctx.shadowBlur = blur;
      ctx.beginPath();
      ctx.arc(SUN.x, SUN.y, SUN.r - 1, Math.PI * 1.02, Math.PI * 1.98);
      ctx.stroke();
    };
    arc(20 + 10 * breath, .06 + .17 * breath, 34);
    arc(7, .12 + .38 * breath, 22);
    arc(2.4, .3 + .7 * breath, 10);
    ctx.shadowBlur = 0;
    // sunburst where the light crests the top
    const top = SUN.y - SUN.r + 3;
    spot(SUN.x, top, 62 + 34 * breath, [[0, 'rgba(255,236,180,' + (.2 + .65 * breath) + ')'], [.25, 'rgba(255,200,90,' + (.1 + .3 * breath) + ')'], [1, 'rgba(255,170,40,0)']], .5);
    spot(SUN.x, top, 130 + 70 * breath, [[0, 'rgba(255,238,190,' + (.15 + .7 * breath) + ')'], [1, 'rgba(255,190,70,0)']], .045);
    // a glint that drifts along the front wave every nine seconds
    const p = (t % 9) / 9;
    const gx = 440 + 480 * p, gy = crest(gx) + 12 + 4.2 * Math.sin(gx / 88 - t * .95);
    const glow = Math.sin(p * Math.PI);
    const glint = ctx.createRadialGradient(gx, gy, 0, gx, gy, 62);
    glint.addColorStop(0, 'rgba(255,214,130,' + .3 * glow + ')');
    glint.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(-.2);
    ctx.scale(1, .26);
    ctx.translate(-gx, -gy);
    ctx.fillStyle = glint;
    ctx.fillRect(gx - 62, gy - 62, 124, 124);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    const lid = ctx.createLinearGradient(0, 0, 0, 16);
    lid.addColorStop(0, 'rgba(0,0,0,1)');
    lid.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lid;
    ctx.fillRect(0, 0, W, 16);
  }

  window.animateSunrise = function (hero) {
    const img = hero.querySelector('img');
    if (!img || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    canvas.className = 'sc-sunrise';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    function start() {
      draw(ctx, img, 0);
      img.after(canvas);
      img.style.visibility = 'hidden';
      let last = 0, seen = false;
      const frame = now => {
        if (hero.isConnected) seen = true;
        else if (seen) return;                                   // the screen was replaced: stop
        if (now - last >= 32 && canvas.offsetParent) { last = now; draw(ctx, img, now / 1000); }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
    if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start, { once: true });
    canvas.drawAt = seconds => draw(ctx, img, seconds);          // lets a still frame be checked
  };
})();
