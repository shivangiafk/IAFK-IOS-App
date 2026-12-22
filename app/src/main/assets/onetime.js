/* The same screen serves a SIP (pass sip: true): a date picker takes the place of the NAV date.
   One-time investment screen: amount, quick-add buttons, payment method and its own number pad.
   There is no text field, so the phone's keyboard never opens. flows.js owns the order itself. */
(function () {
  const QUICK = [5000, 10000, 30000];
  const METHODS = [
    { id: 'phonepe', name: 'PhonePe UPI', mark: 'पे' },
    { id: 'gpay', name: 'Google Pay UPI', mark: 'G' },
    { id: 'netbank', name: 'Net banking', mark: '₹' }
  ];
  const SIP_QUICK = [1000, 2000, 5000];
  // Mandates already set up with the bank: a SIP is collected through one of them.
  const MANDATES = [
    { id: 'bandhan', bank: 'Bandhan Bank', short: 'Bandhan', mark: 'BB', acct: '···· 3870', limit: 100000 },
    { id: 'hdfc', bank: 'HDFC Bank', short: 'HDFC', mark: 'HD', acct: '···· 5521', limit: 50000 },
    { id: 'sbi', bank: 'State Bank of India', short: 'SBI', mark: 'SB', acct: '···· 0917', limit: 25000 }
  ];
  window.SIP_MANDATES = MANDATES;
  const lakh = n => '₹' + n.toLocaleString('en-IN');
  const BANK = 'BANDHAN BANK LIMITED ···· 3870';
  let method = METHODS[0];                       // remembered while the app is open
  window.payMethod = () => method;               // the cart's Checkout pays the same way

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
  const icon = (cls, d) => {
    const s = el('span', cls);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>';
    return s;
  };
  // A tappable card: a small gold icon tile, a label, and the chosen value (or a prompt while nothing is chosen).
  const pickCard = (cls, run, svgPath, label) => {
    const value = el('strong', '');
    const b = press('ot-pick ' + cls, run,
      icon('ot-pick-ico', svgPath),
      el('span', 'ot-pick-copy', el('small', '', label), value),
      icon('ot-down', 'm6 9 6 6 6-6'));
    b.setAttribute('aria-haspopup', 'dialog');
    return { b, value };
  };
  const buzz = () => { if (navigator.vibrate) navigator.vibrate(8); };

  // The next weekday: orders are priced on a market day.
  function navDate() {
    const day = new Date();
    do { day.setDate(day.getDate() + 1); } while (day.getDay() === 0 || day.getDay() === 6);
    return day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  // "1234567.5" -> "12,34,567.5", keeping a trailing point while it is being typed.
  function pretty(typed) {
    if (!typed) return '0';
    const [whole, part] = typed.split('.');
    return Number(whole || 0).toLocaleString('en-IN') + (part === undefined ? '' : '.' + part);
  }

  // The next time the given day of the month comes round.
  window.nextSipDate = day => {
    const today = new Date();
    const date = new Date(today.getFullYear(), today.getMonth(), day);
    if (date <= today) date.setMonth(date.getMonth() + 1);
    return date;
  };

  // SIP frequency: how often, and on which day. A SIP is { freq, day, weekday, month } besides its amount.
  const FREQS = [
    { id: 'daily', label: 'Daily', per: 'a day' },
    { id: 'weekly', label: 'Weekly', per: 'a week' },
    { id: 'monthly', label: 'Monthly', per: 'a month' },
    { id: 'quarterly', label: 'Quarterly', per: 'a quarter' },
    { id: 'annual', label: 'Annual', per: 'a year' }
  ];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ordinal = d => d + (d > 10 && d < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] || 'th');
  const freqOf = sip => FREQS.find(f => f.id === (sip && sip.freq)) || FREQS[2];
  window.SIP_FREQS = FREQS;
  window.sipFreq = freqOf;
  // The next instalment: daily on the next weekday, weekly on the chosen weekday, the rest on the chosen date.
  window.sipNext = sip => {
    const now = new Date(), day = sip.day || 5;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const f = freqOf(sip).id;
    if (f === 'daily') { const d = new Date(today); do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0 || d.getDay() === 6); return d; }
    if (f === 'weekly') { const d = new Date(today); do { d.setDate(d.getDate() + 1); } while (d.getDay() !== (sip.weekday == null ? 1 : sip.weekday)); return d; }
    if (f === 'annual') { const d = new Date(now.getFullYear(), sip.month == null ? 0 : sip.month, day); if (d <= today) d.setFullYear(d.getFullYear() + 1); return d; }
    return window.nextSipDate(day);
  };
  // "Monthly on 5th", "Every Monday", "Daily on market days"
  window.sipPhrase = sip => {
    const f = freqOf(sip).id, day = sip.day || 5;
    if (f === 'daily') return 'Daily on market days';
    if (f === 'weekly') return 'Every ' + WEEKDAYS[sip.weekday == null ? 1 : sip.weekday];
    if (f === 'quarterly') return 'Quarterly on ' + ordinal(day);
    if (f === 'annual') return 'Every year on ' + day + ' ' + MONTHS[sip.month == null ? 0 : sip.month];
    return 'Monthly on ' + ordinal(day);
  };
  // What a SIP adds up to in a month, so the totals on the SIPs tab stay comparable.
  window.sipMonthly = sip => sip.amount * ({ daily: 21, weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, annual: 1 / 12 }[freqOf(sip).id]);
  const nth = d => d + (d > 10 && d < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] || 'th');
  const longDate = date => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const CALENDAR = 'M5 5.5h14A1.5 1.5 0 0 1 20.5 7v12a1.5 1.5 0 0 1-1.5 1.500H5A1.500 1.500 0 0 1 3.500 19V7A1.500 1.500 0 0 1 5 5.500zM3.500 10h17M8 3v4.500M16 3v4.500M12 15h.01';

  // The gold key that is slid to pay. One Time, SIP and the cart's Review all use this one.
  // words: the lettering on the key, 'invest' or 'redeem'. ready(): may it be slid now. begin(): called as the key turns, returns what to do once it has.
  window.keySlider = function ({ label, ready, refused, touched, begin, words = 'invest' }) {
    const art = (cls, src) => {
      const img = el('img', cls);
      img.src = src;
      img.alt = '';
      img.draggable = false;
      return img;
    };
    const deco = cls => { const i = el('i', cls); i.setAttribute('aria-hidden', 'true'); return i; };
    const knob = press('ot-knob', () => {}, art('', 'invest-key-knob.webp'));
    knob.setAttribute('aria-label', label);
    const slider = el('div', 'ot-slide',
      art('ot-track', 'invest-key-track.webp'), deco('ot-trail'),
      art('ot-words', words + '-key-label.webp'), art('ot-glint', words + '-key-glint.webp'),
      knob, deco('ot-burst'), icon('ot-tick', 'm5 12.5 4.5 4.5L19 7.5'));

    // Same feel as the sign-in slider: the coin follows the finger exactly, then a spring takes over,
    // carrying the speed of the swipe. A quick flick past halfway is enough.
    const DONE_AT = .8;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let sent = false, drag = null, at = 0, speed = 0, frame = 0, timer = 0;
    function place(p) {
      at = p;
      slider.style.setProperty('--p', p.toFixed(4));
      slider.style.setProperty('--g', Math.min(1, Math.max(0, p)).toFixed(4));
    }
    const stop = () => { cancelAnimationFrame(frame); frame = 0; clearTimeout(timer); };
    function glide(to, stiffness, damping, rest) {
      cancelAnimationFrame(frame);
      if (still) { speed = 0; place(to); if (rest) rest(); return; }
      let last = performance.now();
      const step = now => {
        let left = Math.min(.064, Math.max(0, (now - last) / 1000));
        last = now;
        let x = at;
        while (left > 0) {
          const dt = Math.min(left, 1 / 120);
          speed += (stiffness * (to - x) - damping * speed) * dt;
          x += speed * dt;
          left -= dt;
        }
        if (Math.abs(to - x) < .001 && Math.abs(speed) < .02) { speed = 0; frame = 0; place(to); if (rest) rest(); return; }
        place(Math.min(1.025, Math.max(-.025, x)));
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }
    function springBack() {
      slider.classList.remove('dragging', 'armed');
      glide(0, 230, 24, () => { if (!drag) slider.classList.remove('moving'); });
    }
    // Sliding the key (or pressing Enter on it) places the order.
    function submit() {
      if (sent) return;
      if (!ready()) { stop(); springBack(); if (refused) refused(); return; }
      sent = true;
      stop();
      slider.classList.remove('dragging');
      slider.classList.add('moving', 'armed', 'sent');
      glide(1, 300, 32);
      const finish = begin();
      timer = setTimeout(() => {
        slider.classList.add('complete');
        if (window.sfx) window.sfx('slide');
        if (navigator.vibrate) navigator.vibrate([12, 40, 24]);
        timer = setTimeout(() => { if (slider.isConnected) finish(slider.querySelector('.ot-tick')); }, 520);
      }, 260);
    }
    // A small nudge that shows which way to go.
    function hint() {
      if (still || sent || drag || frame || at !== 0 || !ready()) return;
      slider.classList.add('moving');
      speed = 0;
      glide(.14, 120, 17);
      timer = setTimeout(() => { if (!drag && !sent) springBack(); }, 380);
    }
    let onScreen = false;
    const nudging = setInterval(() => { if (slider.isConnected) { onScreen = true; hint(); } else if (onScreen) clearInterval(nudging); }, 3600);

    knob.addEventListener('pointerdown', event => {
      if (sent || drag || event.button > 0) return;
      stop();
      speed = 0;
      // The coin is 800 of the artwork's 1948 units wide, so it can travel the other 1148.
      const span = slider.offsetWidth * 1148 / 1948 || 1;
      drag = { id: event.pointerId, x: event.clientX - at * span, span, last: at, time: event.timeStamp, moved: false, start: event.clientX };
      try { knob.setPointerCapture(event.pointerId); } catch (_) {}
      slider.classList.add('moving', 'dragging');
      if (touched) touched();
    });
    knob.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      let next = (event.clientX - drag.x) / drag.span;
      // Past either end, or with no valid amount, the coin resists instead of stopping dead.
      const end = ready() ? 1 : .12;
      if (next > end) next = end + Math.min(end < 1 ? .06 : .025, (next - end) * .12);
      if (next < 0) next = Math.max(-.025, next * .15);
      const dt = (event.timeStamp - drag.time) / 1000;
      if (dt > .004) { speed = speed * .3 + ((next - drag.last) / dt) * .7; drag.last = next; drag.time = event.timeStamp; }
      if (Math.abs(event.clientX - drag.start) > 4) drag.moved = true;
      place(next);
      const armed = next >= DONE_AT;
      if (armed !== slider.classList.contains('armed')) { slider.classList.toggle('armed', armed); if (armed) buzz(); }
    });
    function release(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const { moved, time } = drag;
      drag = null;
      if (event.timeStamp - time > 90) speed = 0;               // the finger paused before lifting
      speed = Math.min(6, Math.max(-6, speed));
      const lifted = event.type === 'pointerup';
      const flung = at > .45 && at + speed * .14 >= 1;
      if (lifted && ready() && (at >= DONE_AT || flung)) { submit(); return; }
      if (lifted && !ready()) { submit(); return; }
      springBack();
      if (lifted && !moved) timer = setTimeout(hint, 120);
    }
    knob.addEventListener('pointerup', release);
    knob.addEventListener('pointercancel', release);
    // A click with no pointer behind it is a keyboard or screen reader.
    knob.addEventListener('click', event => { if (event.detail === 0) submit(); });
    place(0);

    return { node: slider, submit };
  };

  // state: { amount: string }, kept by the caller so Back from Review returns to the same number.
  window.oneTimeView = function ({ state, min, max, onInvest, sip, folio }) {
    const number = el('span', 'ot-number');
    const amount = el('div', 'ot-amount', el('span', 'ot-rupee', '₹'), number);
    amount.setAttribute('aria-live', 'polite');
    const error = el('p', 'ot-error');
    error.setAttribute('role', 'alert');
    const value = () => Number(state.amount || 0);

    function show(bump) {
      number.textContent = pretty(state.amount);
      amount.classList.toggle('long', number.textContent.length > 8);
      slider.classList.toggle('ready', value() >= min && value() <= max);
      error.textContent = '';
      if (bump && amount.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        amount.animate([{ scale: 1.09 }, { scale: 1 }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    }
    function refuse(message) {
      if (window.sfx) window.sfx('error');
      error.textContent = message;
      if (amount.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        amount.animate([{ translate: '0' }, { translate: '-9px' }, { translate: '8px' }, { translate: '-5px' }, { translate: '0' }], 320);
      }
    }
    const limit = () => 'The limit is ₹' + max.toLocaleString('en-IN') + '.';
    function type(key) {
      let next = state.amount;
      if (key === 'back') next = next.slice(0, -1);
      else if (key === '.') { if (next.includes('.')) return; next = (next || '0') + '.'; }
      else {
        if (/\.\d\d$/.test(next)) return;                        // paise stop at two places
        next = next === '0' ? key : next + key;
        if (next === '0' && key === '0') next = '';
      }
      if (Number(next) > max) { refuse(limit()); return; }
      state.amount = next;
      if (window.sfx) window.sfx('tap');
      show(key !== 'back');
    }
    function add(more) {
      const total = Math.round((value() + more) * 100) / 100;
      if (total > max) { refuse(limit()); return; }
      state.amount = String(total);
      if (window.sfx) window.sfx('tap');
      show(true);
      buzz();
    }
    // Folio: use the one already held in this fund, or open a new one. Held funds default to the existing folio.
    const existing = folio && folio.existing, fresh = folio && folio.fresh;
    if (folio && !state.folio) state.folio = existing ? 'existing' : 'new';
    function folioNow() { return folio ? { mode: state.folio, number: state.folio === 'existing' ? existing : fresh } : null; }
    let folioRow = null;
    if (folio) {
      const card = (mode, title, sub, disabled) => {
        const b = press('ot-fcard', () => { if (b.disabled) return; state.folio = mode; paintFolio(); buzz(); if (window.sfx) window.sfx('tap'); },
          el('span', 'ot-fradio'), el('span', 'ot-fcopy', el('strong', '', title), el('small', '', sub)));
        b.dataset.mode = mode;
        if (disabled) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
        return b;
      };
      const row = el('div', 'ot-fcards',
        card('existing', 'Existing', existing || 'None held yet', !existing),
        card('new', 'New', 'Created on order', false));
      row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Folio');
      function paintFolio() {
        row.querySelectorAll('.ot-fcard').forEach(b => { const on = b.dataset.mode === state.folio; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      }
      folioRow = el('div', 'ot-folio', el('p', 'ot-folio-label', 'Choose a folio'), row);
      paintFolio();
    }

    // A SIP also needs its frequency, date and mandate. Returns what is still missing, first one first.
    let sipParts = null;
    const missing = () => {
      if (!sip || !sipParts) return null;
      if (!state.freq) return 'freq';
      if (!sipParts.dateDone()) return 'date';
      if (!state.mandate) return 'mandate';
      if (state.mandate.limit < value()) return 'limit';
      return null;
    };
    const complete = () => !missing();
    const refreshReady = () => { if (typeof slider !== 'undefined') slider.classList.toggle('ready', value() >= min && value() <= max); };
    const key = window.keySlider({
      label: 'Slide to invest',
      ready: () => value() >= min && complete(),
      refused: () => {
        if (value() < min) { refuse('Enter at least ₹' + min.toLocaleString('en-IN') + (sip ? ' to start a SIP.' : ' to invest.')); return; }
        const gap = missing();
        const target = { freq: sipParts && sipParts.chips, date: sipParts && sipParts.date, mandate: sipParts && sipParts.mandate, limit: sipParts && sipParts.mandate }[gap];
        refuse({ freq: 'Choose how often the SIP runs.', date: 'Choose the SIP date.', mandate: 'Choose a mandate to start the SIP.', limit: 'This mandate covers up to ' + (state.mandate ? lakh(state.mandate.limit) : '') + '. Pick another or lower the amount.' }[gap]);
        if (target) { target.classList.add('need'); if (target.scrollIntoView) target.scrollIntoView({ block: 'nearest' }); }
      },
      touched: () => { error.textContent = ''; },
      // what is being bought is fixed the moment the key is turned
      begin: () => {
        const chosen = method, total = value(), picked = folioNow(), mandate = state.mandate;
        return tick => {
          const place = () => { if (root.isConnected) onInvest(total, chosen, picked, { mandate }); };
          const sweep = window.paymentDeclined && window.paymentDeclined(total) ? window.paymentFailSweep : window.paymentSweep;
          if (sweep) sweep(tick, place); else place();
        };
      }
    });
    const slider = key.node, submit = key.submit;

    const chips = el('div', 'ot-chips', ...(sip ? SIP_QUICK : QUICK).map(q => press('ot-chip', () => add(q), el('span', 'ot-plus', '+'), '₹' + q.toLocaleString('en-IN'))));

    const info = el('p', 'ot-info', 'Your units are allotted at the fund price (NAV) of this date. It can move if payment is delayed or the market is closed.');
    info.hidden = true;
    info.id = 'otInfo';
    const why = press('ot-why', () => { info.hidden = !info.hidden; why.setAttribute('aria-expanded', String(!info.hidden)); }, icon('', 'M12 11v6M12 7.4v.1'));
    why.setAttribute('aria-label', 'What is the NAV date?');
    why.setAttribute('aria-expanded', 'false');
    why.setAttribute('aria-controls', 'otInfo');

    const payMark = el('span', 'ot-mark');
    const payName = el('strong', '');
    function showMethod() {
      payMark.textContent = method.mark;
      payMark.dataset.method = method.id;
      payName.textContent = method.name;
    }
    showMethod();
    const pay = press('ot-pay', () => openSheet(true), payMark, el('span', 'ot-pay-copy', payName, el('small', '', BANK)), icon('ot-chevron', 'm9 5 7 7-7 7'));
    pay.setAttribute('aria-haspopup', 'dialog');

    const sheet = el('div', 'ot-sheet');
    sheet.hidden = true;
    function showSheet(label, ...kids) {
      const panel = el('div', 'ot-panel', el('h2', '', label), ...kids, press('ot-close', () => openSheet(false), 'Cancel'));
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', label);
      sheet.replaceChildren(panel);
      sheet.hidden = false;
    }
    function openSheet(open) {
      sheet.hidden = !open;
      if (!open) return;
      const options = METHODS.map(m => {
        const mark = el('span', 'ot-mark', m.mark);
        mark.dataset.method = m.id;
        const b = press('ot-option', () => { method = m; showMethod(); openSheet(false); }, mark, el('span', 'ot-pay-copy', el('strong', '', m.name), el('small', '', BANK)), el('i', 'ot-radio'));
        b.setAttribute('aria-pressed', String(m.id === method.id));
        return b;
      });
      showSheet('Pay with', ...options);
    }
    sheet.addEventListener('click', event => { if (event.target === sheet) openSheet(false); });

    // SIP frequency, then the date that goes with it: a weekday, a day of the month, or a day and month.
    let middle = null;
    if (sip) {
      // Nothing is pre-chosen: the frequency, the date and the mandate are each picked before the SIP can start.
      const first = el('p', 'ot-first');
      const tick = () => { buzz(); if (window.sfx) window.sfx('tap'); };
      const BLANK = { value: null, text: 'Choose' };
      const days = () => [BLANK, ...Array.from({ length: 28 }, (_, i) => ({ value: i + 1, text: ordinal(i + 1) }))];
      const picked = v => (v == null ? undefined : v);
      const freqWheel = window.drum({ label: 'Frequency', items: [BLANK, ...FREQS.map(f => ({ value: f.id, text: f.label }))], value: picked(state.freq) || null,
        onPick: id => {
          state.freq = picked(id); state.day = undefined; state.weekday = undefined; state.month = undefined;
          freqWheel.classList.remove('need'); loadDates(); showDay(); tick();
        } });
      // The date wheels change with the frequency: none to choose for daily, a weekday, a day, or a month and a day.
      const monthWheel = window.drum({ label: 'Month', items: [BLANK], value: null, onPick: m => { state.month = picked(m); monthWheel.classList.remove('need'); showDay(); tick(); } });
      const dayWheel = window.drum({ label: 'SIP date', items: [BLANK], value: null, onPick: d => {
        if (state.freq === 'weekly') state.weekday = picked(d); else state.day = picked(d);
        dayWheel.classList.remove('need'); showDay(); tick();
      } });
      monthWheel.classList.add('drum-date'); dayWheel.classList.add('drum-date');
      function loadDates() {
        const f = state.freq;
        monthWheel.hidden = f !== 'annual';
        monthWheel.classList.remove('need'); dayWheel.classList.remove('need');
        if (f === 'annual') monthWheel.drumSet([BLANK, ...MONTHS.map((m, i) => ({ value: i, text: m.slice(0, 3) }))], state.month == null ? null : state.month, 'Month');
        if (!f) dayWheel.drumSet([{ value: null, text: '\u2013' }], null, 'SIP date');
        else if (f === 'daily') dayWheel.drumSet([{ value: null, text: 'Market days' }], null, 'SIP date');
        else if (f === 'weekly') dayWheel.drumSet([BLANK, ...[1, 2, 3, 4, 5].map(d => ({ value: d, text: WEEKDAYS[d].slice(0, 3) }))], state.weekday == null ? null : state.weekday, 'Weekday');
        else dayWheel.drumSet(days(), state.day || null, f === 'annual' ? 'Date' : 'SIP date');
      }
      const dateDone = () => {
        const f = state.freq;
        if (!f) return false;
        if (f === 'daily') return true;
        if (f === 'weekly') return state.weekday != null;
        if (f === 'annual') return state.month != null && !!state.day;
        return !!state.day;
      };
      const showDay = () => {
        const done = dateDone();
        first.textContent = done ? 'First instalment: ' + longDate(window.sipNext(state)) : '';
        first.hidden = !done;
        if (done && first.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) first.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
        refreshReady();
      };
      // Choose mandate: one of the mandates already registered.
      const mandateCard = pickCard('ot-pick-mandate', () => pickMandate(), 'M3.5 10 12 4l8.500 6M5 10.500v7M9.500 10.500v7M14.500 10.500v7M19 10.500v7M3.500 20h17', 'Mandate');
      const mandate = mandateCard.b, mandateName = mandateCard.value;
      const showMandate = () => {
        const m = state.mandate;
        mandateName.textContent = m ? m.short + ' ··' + m.acct.slice(-4) : 'Choose';
        mandate.classList.toggle('empty', !m);
        mandate.classList.remove('need');
        refreshReady();
      };
      function pickMandate() {
        const opts = MANDATES.map(m => {
          const mark = el('span', 'ot-mark', m.mark);
          mark.dataset.method = 'mandate';
          const b = press('ot-option', () => { state.mandate = m; showMandate(); openSheet(false); buzz(); if (window.sfx) window.sfx('tap'); },
            mark, el('span', 'ot-pay-copy', el('strong', '', m.bank), el('small', '', m.acct + ' · Limit ' + lakh(m.limit))), el('i', 'ot-radio'));
          b.setAttribute('aria-pressed', String(!!state.mandate && state.mandate.id === m.id));
          return b;
        });
        showSheet('Choose mandate', el('p', 'ot-hint', 'Your SIP is collected from this account on each date. The mandate limit must cover the amount.'), ...opts);
      }
      loadDates();
      showDay();
      showMandate();
      // A refused slide points at the wheel that still needs a choice.
      const dateTarget = () => (state.freq === 'annual' && state.month == null ? monthWheel : dayWheel);
      sipParts = { chips: freqWheel, get date() { return dateTarget(); }, mandate, dateDone, showDay };
      middle = el('div', 'ot-nav ot-when', el('div', 'ot-wheels ot-freq', freqWheel, monthWheel, dayWheel), mandate, first);
    }

    // Hold the delete key to clear everything.
    let hold = 0;
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map(key => {
      const b = press('ot-key', () => { type(key); buzz(); },
        key === 'back' ? icon('ot-erase', 'M9 5h10a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 19H9l-6-7zM11 9.5l5 5m0-5-5 5') : key);
      if (key === 'back') {
        b.setAttribute('aria-label', 'Delete');
        const stop = () => clearTimeout(hold);
        b.addEventListener('pointerdown', () => { hold = setTimeout(() => { state.amount = ''; show(false); }, 600); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, stop));
      }
      if (key === '.') b.setAttribute('aria-label', 'Decimal point');
      return b;
    });

    const root = el('div', 'ot',
      el('div', 'ot-top', el('p', 'ot-label', 'Investment amount'), amount, chips, error),
      middle || el('div', 'ot-nav', el('p', '', 'Expected NAV date: ' + navDate(), why), info),
      folioRow,
      el('div', 'ot-keys', ...keys),
      el('div', 'ot-foot', slider),
      sheet);
    show(false);

    // A real keyboard works too (on a computer).
    let seen = false;
    function onKey(event) {
      if (!root.isConnected) { if (seen) document.removeEventListener('keydown', onKey); return; }
      seen = true;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (/^[0-9.]$/.test(event.key)) type(event.key);
      else if (event.key === 'Backspace') type('back');
      else if (event.key === 'Enter' && !(event.target.closest && event.target.closest('button'))) submit();
      else return;
      event.preventDefault();
    }
    document.addEventListener('keydown', onKey);
    return root;
  };
})();
