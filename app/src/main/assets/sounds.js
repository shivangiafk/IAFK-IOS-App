/* Sound effects, made on the spot with Web Audio so there are no files to load and it all works offline.
   window.sfx('name') plays one; anything that goes wrong is silent.

   The voice of the app: soft, low and short, like a well-made banking app. Pure tones with a gentle attack and a
   natural fade, a little warmth from a soft low-pass filter, and a touch of room so nothing sounds dry or digital.
   Notes come from one calm scale, nothing is bright or busy, and a confirmation is two notes, never a fanfare. */
(function () {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx = null, out = null, noise = null;

  // The notes in use (Hz): a major scale around C, so every cue sits in the same key.
  const N = { G3: 196, C4: 261.63, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, B5: 987.77, C6: 1046.5 };

  function build(context) {
    const bus = context.createGain();
    bus.gain.value = .8;
    const warm = context.createBiquadFilter();           // takes the edge off, as a speaker would
    warm.type = 'lowpass';
    warm.frequency.value = 4800;
    warm.Q.value = .5;
    const squash = context.createDynamicsCompressor();   // keeps layered notes clean on phone speakers
    squash.threshold.value = -9;
    squash.knee.value = 6;
    squash.ratio.value = 3;
    // A short, soft room: the tail of each sound, so it has air around it.
    const room = context.createConvolver();
    const length = Math.floor(context.sampleRate * .45), tail = context.createBuffer(2, length, context.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = tail.getChannelData(c);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.2);
    }
    room.buffer = tail;
    const wet = context.createGain();
    wet.gain.value = .22;
    bus.connect(warm);
    warm.connect(squash);
    warm.connect(room);
    room.connect(wet);
    wet.connect(squash);
    squash.connect(context.destination);
    const hiss = context.createBuffer(1, context.sampleRate * 1.5, context.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return { bus, hiss };
  }

  function ready() {
    if (!Audio) return null;
    if (!ctx) {
      ctx = new Audio();
      const made = build(ctx);
      out = made.bus; noise = made.hiss;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  // Browsers only allow sound after a touch, so wake it on the first one.
  ['pointerdown', 'keydown'].forEach(type => document.addEventListener(type, () => { try { ready(); } catch (_) {} }, true));

  function envelope(start, length, peak, attack) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(.0001, start + length);
    g.connect(out);
    return g;
  }
  function tone(at, freq, length, peak, { to, attack = .012, type = 'sine' } = {}) {
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + length);
    osc.connect(envelope(start, length, peak, attack));
    osc.start(start);
    osc.stop(start + length + .05);
  }
  // A soft struck-glass note: the pitch plus a quiet octave above that fades sooner.
  function chime(at, freq, length, peak) {
    tone(at, freq, length, peak, { attack: .008 });
    tone(at, freq * 2, length * .45, peak * .22, { attack: .006 });
  }
  // A breath of filtered air under a movement; felt more than heard.
  function air(at, length, from, to, peak) {
    const start = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = .7;
    band.frequency.setValueAtTime(from, start);
    band.frequency.exponentialRampToValueAtTime(to, start + length);
    src.connect(band);
    band.connect(envelope(start, length, peak, length * .5));
    src.start(start);
    src.stop(start + length + .05);
  }

  const sounds = {
    // keypad, chips: a dry, soft tick
    tap: () => tone(0, 640, .05, .24, { to: 560, attack: .004 }),
    // any ordinary button
    select: () => tone(0, 720, .04, .14, { to: 660, attack: .004 }),
    // bottom tabs
    nav: () => tone(0, 520, .07, .22, { to: 470, attack: .005 }),
    // a screen opening, and the way back
    open: () => { air(0, .2, 700, 1800, .03); tone(.01, N.G4, .12, .16, { to: N.C5 }); },
    back: () => { air(0, .18, 1800, 700, .025); tone(.01, N.C5, .11, .15, { to: N.G4 }); },
    // a switch
    toggle: () => tone(0, 760, .06, .22, { to: 840, attack: .005 }),
    // a question appearing
    dialog: () => chime(0, N.G4, .32, .16),
    // a slider reaching the end: one clean step up
    slide: () => {
      tone(0, N.C5, .14, .1);
      chime(.08, N.G5, .42, .12);
    },
    // not allowed: two low, soft notes stepping down
    error: () => {
      tone(0, N.A4 * .5, .14, .14, { attack: .01 });
      tone(.11, N.E4 * .5, .22, .14, { attack: .01 });
    },
    // the coin rising out of the slider: a gentle swell
    leap: () => {
      air(.02, .7, 400, 2200, .025);
      tone(.04, N.C4, .7, .045, { to: N.C5, attack: .35 });
    },
    // payment complete: two soft rising chimes, a calm exhale after
    success: () => {
      tone(0, 110, .22, .16, { to: 70, attack: .01 });
      chime(.04, N.E5, .9, .17);
      chime(.2, N.B5, 1.1, .15);
      chime(.2, N.E4, 1.2, .06);
    },
    // the receipt settling: a soft landing and one quiet note
    land: () => {
      tone(0, 150, .14, .12, { to: 100, attack: .008 });
      chime(.12, N.G5, .6, .08);
    },
    // signed in: three gentle rising notes
    welcome: () => {
      [N.C5, N.E5, N.G5].forEach((f, i) => chime(i * .13, f, .9 - i * .08, .11));
      tone(0, N.C4, 1.1, .05, { attack: .1 });
    },
    // the welcome screen parting
    reveal: () => { air(0, .5, 500, 1800, .018); chime(.18, N.C6, .5, .05); },
    // payment declined: two soft notes stepping down, nothing harsh
    fail: () => {
      tone(0, N.G4, .24, .13, { to: N.G4 * .97, attack: .01 });
      tone(.17, N.E4, .42, .13, { to: N.E4 * .97, attack: .01 });
      tone(.17, N.C4 * .5, .4, .06, { attack: .02 });
    },
    // the money coming back after a decline
    safe: () => chime(0, N.C5, .5, .12),
    // other orders placed: two soft notes
    confirm: () => {
      chime(0, N.C5, .5, .11);
      chime(.12, N.G5, .8, .12);
    },
    // opening the app: a low warm swell and a single clear note
    launch: () => {
      tone(0, N.G3 * .5, 2.4, .11, { attack: .9 });
      tone(0, N.G3, 2.4, .07, { attack: 1 });
      chime(1.15, N.G5, 1.3, .1);
      chime(1.45, N.C6, 1.5, .08);
    },
    // signing out: a calm falling pair
    bye: () => {
      tone(.7, N.G3, 1.2, .06, { attack: .2 });
      chime(.8, N.G5, .9, .08);
      chime(1.05, N.E5, 1.1, .08);
      chime(1.4, N.C5, 1.4, .07);
    }
  };

  window.sfx = function (name) {
    try {
      if (!sounds[name] || document.hidden) return;
      if (window.prefs && !window.prefs.get('sound')) return;
      if (!ready()) return;
      if (name === 'launch' && ctx.state !== 'running') return;   // never play the opening late, after the first touch
      out.gain.value = { soft: .4, normal: .8, loud: 1.2 }[window.prefs ? window.prefs.get('volume') : 'normal'] || .8;
      sounds[name]();
    } catch (_) {}
  };

  // Renders a sound to numbers without playing it, so levels can be checked: { peak, seconds }.
  window.sfxMeasure = async function (name) {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Offline || !sounds[name]) return null;
    const keep = [ctx, out, noise];
    const offline = new Offline(2, 44100 * 4, 44100);
    ctx = offline;
    const made = build(offline);
    out = made.bus; noise = made.hiss;
    try { sounds[name](); } finally { /* restore below */ }
    const rendered = await offline.startRendering();
    [ctx, out, noise] = keep;
    let peak = 0, last = 0;
    for (let c = 0; c < rendered.numberOfChannels; c++) {
      const data = rendered.getChannelData(c);
      for (let i = 0; i < data.length; i++) { const v = Math.abs(data[i]); if (v > peak) peak = v; if (v > .002) last = Math.max(last, i); }
    }
    return { peak: Math.round(peak * 1000) / 1000, seconds: Math.round(last / 441) / 100 };
  };
})();
