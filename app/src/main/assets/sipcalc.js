/* SIP / Lumpsum, SWP and STP calculator screens. flows.js opens them inside the shared page shell, so Back works.
   Everything is live text and CSS; only the sunrise is an image. */
(function () {
  const rupees = v => '₹' + Math.round(v).toLocaleString('en-IN');
  const TYPES = {
    money: { show: rupees, mode: 'numeric', digits: 9 },
    rate: { show: v => v + '%', mode: 'decimal', digits: 5 },
    years: { show: v => v + (v === 1 ? ' year' : ' years'), mode: 'numeric', digits: 2 }
  };

  // Monthly withdrawals: the balance earns for the month, then the withdrawal comes out, until it is used up.
  function withdraw({ amount, monthly, rate, years }) {
    let balance = amount, taken = 0, month = 0;
    for (; month < years * 12 && balance > 0; month++) {
      balance *= 1 + rate / 1200;
      const out = Math.min(monthly, balance);
      balance -= out; taken += out;
    }
    return { balance, taken, runsOut: balance < 1 && month < years * 12 ? month : 0 };
  }
  // Monthly transfers: move money from the first fund to the second, then both earn for the month.
  function transfer({ amount, monthly, rate, target, years }) {
    let source = amount, grown = 0, month = 0, used = 0;
    for (; month < years * 12; month++) {
      const move = Math.min(monthly, source);
      if (move > 0) used = month + 1;
      source = (source - move) * (1 + rate / 1200);
      grown = (grown + move) * (1 + target / 1200);
    }
    return { source, grown, emptied: source < 1 && used < years * 12 ? used : 0 };
  }
  const span = m => [Math.floor(m / 12) && TYPES.years.show(Math.floor(m / 12)), m % 12 && m % 12 + (m % 12 === 1 ? ' month' : ' months')].filter(Boolean).join(' ');

  const growth = (invested, total) => ({
    a: ['Invested', invested], b: ['Estimated gain', total - invested],
    legend: ['Invested amount', 'Estimated returns'], total: ['Total value', total], shares: true
  });
  const years = { key: 'years', type: 'years', icon: 'years', label: 'Duration', aria: 'Duration in years', min: 1, max: 40 };
  const returns = { key: 'rate', type: 'rate', icon: 'rate', label: 'Return (p.a.)', aria: 'Expected return, percent a year', min: 1, max: 30 };

  const CALCULATORS = {
    sip: {
      hero: ['Future <br>Value', 'The power of compounding,<br>realised over time.'],
      modes: true,
      // coin stacks growing, with a coin dropping onto each in turn
      art: '<div class="swp-art sip-art" aria-hidden="true"><img src="sip-hero.webp" alt="" width="525" height="480"><i>₹</i><i>₹</i><i>₹</i></div>',
      // Kept while the app is open, so leaving the screen and coming back keeps what was typed.
      state: { mode: 'sip', sip: { amount: 10000, rate: 12, years: 10 }, lump: { amount: 100000, rate: 12, years: 10 } },
      fields: mode => [
        { key: 'amount', type: 'money', icon: 'amount', aria: 'Investment amount in rupees',
          label: mode === 'sip' ? 'Monthly investment' : 'One-time investment',
          min: mode === 'sip' ? 100 : 500, max: mode === 'sip' ? 1000000 : 10000000 },
        returns, years],
      results(v, mode) {
        if (mode === 'lump') return growth(v.amount, v.amount * Math.pow(1 + v.rate / 100, v.years));
        const n = v.years * 12, r = v.rate / 1200;
        return growth(v.amount * n, v.amount * ((Math.pow(1 + r, n) - 1) / r) * (1 + r));
      }
    },
    swp: {
      hero: ['Monthly <br>Income', 'Withdraw every month while<br>the rest keeps growing.'],
      // its own picture in place of the sunrise: a wallet paying out
      art: '<div class="swp-art" aria-hidden="true"><img src="swp-hero.webp" alt="" width="525" height="480"><i>₹</i><i>₹</i><i>₹</i></div>',
      state: { mode: 'swp', swp: { amount: 1000000, monthly: 8000, rate: 10, years: 10 } },
      fields: () => [
        { key: 'amount', type: 'money', icon: 'amount', label: 'Total investment', aria: 'Total investment in rupees', min: 10000, max: 100000000 },
        { key: 'monthly', type: 'money', icon: 'amount', label: 'Monthly withdrawal', aria: 'Monthly withdrawal in rupees', min: 500, max: 1000000 },
        returns, years],
      results(v) {
        const r = withdraw(v);
        return {
          a: ['Total withdrawn', r.taken], b: ['Final value', r.balance],
          legend: ['Total investment', 'Estimated returns'], values: [v.amount, r.taken + r.balance - v.amount],
          total: ['Withdrawn + final value', r.taken + r.balance],
          note: r.runsOut ? 'Your money runs out after ' + span(r.runsOut) + '.' : ''
        };
      }
    },
    stp: {
      hero: ['Steady <br>Transfer', 'Move money month by month<br>into a growth fund.'],
      // two funds, with coins hopping from the first to the second
      art: '<div class="swp-art stp-art" aria-hidden="true"><img src="stp-hero.webp" alt="" width="525" height="480"><i>₹</i><i>₹</i><i>₹</i></div>',
      state: { mode: 'stp', stp: { amount: 600000, monthly: 10000, rate: 7, target: 12, years: 5 } },
      fields: () => [
        { key: 'amount', type: 'money', icon: 'amount', label: 'Amount in source fund', aria: 'Amount in the source fund in rupees', min: 10000, max: 100000000 },
        { key: 'monthly', type: 'money', icon: 'amount', label: 'Monthly transfer', aria: 'Monthly transfer in rupees', min: 500, max: 1000000 },
        { ...returns, label: 'Source return', aria: 'Source fund return, percent a year' },
        { ...returns, key: 'target', label: 'Target return', aria: 'Target fund return, percent a year' },
        years],
      results(v) {
        const r = transfer(v);
        return {
          a: ['Left in source', r.source], b: ['In target fund', r.grown],
          legend: ['Amount invested', 'Estimated returns'], values: [v.amount, r.source + r.grown - v.amount],
          total: ['Total value', r.source + r.grown],
          note: r.emptied ? 'The source fund is fully moved after ' + span(r.emptied) + '.' : ''
        };
      }
    }
  };

  const ICONS = {
    amount: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M8 13.2h.01M12 13.2h.01M16 13.2h.01M8 16.8h.01M12 16.8h.01M16 16.8h.01" stroke-width="2.4"/>',
    rate: '<path d="M5 20v-5M12 20v-9M19 20V5" stroke-width="3.6"/>',
    years: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7v5.2l3.4 2"/>'
  };
  const PENCIL = '<path d="M4 20h4.2L19 9.2a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8V20ZM13.5 6.5l4 4"/>';
  // Each field is a label around a visible box, so a tap anywhere on it opens the keyboard.
  const field = (f, hint) =>
    '<label class="sc-field" data-key="' + f.key + '"><span class="sc-label"><svg class="sc-icon" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[f.icon] + '</svg>' +
    '<span class="sc-name">' + f.label + '</span></span><span class="sc-box">' +
    '<input type="text" inputmode="' + TYPES[f.type].mode + '" enterkeyhint="' + hint + '" autocomplete="off" spellcheck="false">' +
    '<svg class="sc-edit" viewBox="0 0 24 24" aria-hidden="true">' + PENCIL + '</svg></span></label>';

  function build(calc) {
    const state = calc.state, fields = calc.fields(state.mode);
    const root = document.createElement('div');
    root.className = 'sc';
    root.innerHTML =
      '<div class="sc-hero">' + (calc.art || '<img src="sipcalc-hero.webp" alt="" width="887" height="306">') +
        '<h2>' + calc.hero[0] + '</h2><p>' + calc.hero[1] + '</p></div>' +
      (calc.modes ? '<div class="sc-tabs" role="group" aria-label="Investment type">' +
        '<span class="sc-rail" aria-hidden="true"><i class="sc-pill"></i></span>' +
        '<button type="button" data-mode="sip"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 0 1 13.7-5.2L20 8M20 3.5V8h-4.5M20 13a8 8 0 0 1-13.7 5.2L4 16m0 4.5V16h4.5"/></svg>SIP</span></button>' +
        '<button type="button" data-mode="lump"><span><svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.500 6v6c0 1.5 3.4 2.8 7.500 2.8s7.500-1.300 7.500-2.800V6M4.500 12v6c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800v-6"/></svg>Lumpsum</span></button></div>' : '') +
      '<div class="sc-fields">' + fields.map((f, i) => field(f, i < fields.length - 1 ? 'next' : 'done')).join('') + '</div>' +
      '<p class="sc-error" role="alert"></p>' +
      '<h3>Projected wealth</h3>' +
      '<div class="sc-split">' +
        '<div class="sc-in"><span data-out="aName"></span><strong class="sc-fit" data-out="a"></strong><small data-out="aPct"></small></div>' +
        '<div class="sc-gain"><span data-out="bName"></span><strong class="sc-fit" data-out="b"></strong><small data-out="bPct"></small></div></div>' +
      '<dl class="sc-legend"><div><dt><i></i><span data-out="l1"></span></dt><dd data-out="v1"></dd></div><div><dt><i class="gain"></i><span data-out="l2"></span></dt><dd data-out="v2"></dd></div></dl>' +
      '<div class="sc-total" aria-live="polite"><span data-out="totalName"></span><strong class="sc-fit" data-out="total"></strong></div>' +
      '<p class="sc-note" aria-live="polite"></p>' +
      '<button type="button" class="sc-go">Calculate</button>' +
      '';

    if (!calc.art && window.animateSunrise) window.animateSunrise(root.querySelector('.sc-hero'));

    const error = root.querySelector('.sc-error');
    const inputs = [...root.querySelectorAll('.sc-field input')];
    const keyOf = input => input.closest('[data-key]').dataset.key;
    const spec = key => calc.fields(state.mode).find(f => f.key === key);
    const show = (key, v) => TYPES[spec(key).type].show(v);
    const rangeText = key => 'from ' + show(key, spec(key).min) + ' to ' + show(key, spec(key).max);
    let counting = 0;

    const out = (name, text) => root.querySelectorAll('[data-out="' + name + '"]').forEach(node => { node.textContent = text; });
    function fit() {
      root.querySelectorAll('.sc-fit').forEach(node => {
        node.style.fontSize = '';
        let size = parseFloat(getComputedStyle(node).fontSize);
        while (node.scrollWidth > node.clientWidth && size > 11) node.style.fontSize = (size -= 1) + 'px';
      });
    }
    function results() {
      counting++;
      const r = calc.results(state[state.mode], state.mode);
      const share = r.a[1] / (r.a[1] + r.b[1] || 1) * 100;
      const values = r.values || [r.a[1], r.b[1]];
      out('aName', r.a[0]); out('a', rupees(r.a[1]));
      out('bName', r.b[0]); out('b', rupees(r.b[1]));
      out('aPct', r.shares ? '(' + share.toFixed(1) + '%)' : '');
      out('bPct', r.shares ? '(' + (100 - share).toFixed(1) + '%)' : '');
      out('l1', r.legend[0]); out('v1', rupees(values[0]));
      out('l2', r.legend[1]); out('v2', rupees(values[1]));
      out('totalName', r.total[0]); out('total', rupees(r.total[1]));
      root.querySelector('.sc-note').textContent = r.note || '';
      // The two halves lean towards the bigger share, within limits that keep both readable.
      root.querySelector('.sc-split').style.setProperty('--split', Math.min(57, Math.max(43, share)).toFixed(1) + '%');
      fit();
      return r.total[1];
    }
    function fill(input) {
      const key = keyOf(input);
      input.value = show(key, state[state.mode][key]);
    }
    function setMode(mode) {
      state.mode = mode;
      error.textContent = '';
      const tabs = root.querySelector('.sc-tabs');
      if (tabs) tabs.dataset.mode = mode;
      root.querySelectorAll('.sc-tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      root.querySelector('[data-key="amount"] .sc-name').textContent = spec('amount').label;
      inputs.forEach(fill);
      results();
    }

    inputs.forEach((input, i) => {
      const key = keyOf(input);
      input.setAttribute('aria-label', spec(key).aria);
      const decimal = spec(key).type === 'rate';
      input.addEventListener('focus', () => {
        input.value = String(state[state.mode][key]);
        error.textContent = '';
        // Selecting after the tap finishes means typing replaces the old number on Android and iOS.
        setTimeout(() => { if (document.activeElement === input) input.setSelectionRange(0, input.value.length); }, 60);
      });
      input.addEventListener('input', () => {
        let text = input.value.replace(decimal ? /[^\d.,]/g : /\D/g, '').replace(/,/g, '.');
        if (decimal) {
          const [whole, ...rest] = text.split('.');
          text = rest.length ? whole + '.' + rest.join('').slice(0, 2) : whole;
        }
        text = text.slice(0, TYPES[spec(key).type].digits);
        if (input.value !== text) input.value = text;
        const value = Number(text);
        const { min, max } = spec(key);
        if (text && value >= min && value <= max) { state[state.mode][key] = value; error.textContent = ''; results(); }
        else error.textContent = value > max ? 'Enter a value ' + rangeText(key) + '.' : '';
      });
      input.addEventListener('blur', () => {
        const value = Number(input.value);
        const { min, max } = spec(key);
        if (input.value !== '' && value > 0 && (value < min || value > max)) {
          state[state.mode][key] = Math.min(max, Math.max(min, value));
          error.textContent = 'Set to ' + show(key, state[state.mode][key]) + '. Allowed ' + rangeText(key) + '.';
          results();
        }
        fill(input);
      });
      input.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (inputs[i + 1]) inputs[i + 1].focus(); else { input.blur(); calculate(); }
      });
    });

    function calculate() {
      if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      const total = results();
      const target = root.querySelector('.sc-total');
      const number = target.querySelector('strong');
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
      if (still) return;
      const run = ++counting, start = performance.now();
      const step = now => {
        if (run !== counting) return;
        const t = Math.min(1, (now - start) / 800);
        number.textContent = rupees(total * (1 - Math.pow(1 - t, 4)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(() => { if (run === counting) number.textContent = rupees(total); }, 900);
    }

    root.querySelectorAll('.sc-tabs button').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.mode === state.mode) return;
      setMode(b.dataset.mode);
      // Restart the switch effects each time: the shine on the toggle and the figures rising in.
      root.classList.remove('swap');
      void root.offsetWidth;
      root.classList.add('swap');
    }));
    root.querySelector('.sc-go').addEventListener('click', calculate);
    setMode(state.mode);
    // Fit the screen: start roomy and tighten one step at a time until Calculate is visible without scrolling.
    function layout() {
      if (!root.isConnected) { window.removeEventListener('resize', layout); return; }
      if (inputs.includes(document.activeElement)) return;      // the keyboard is open: don't shift things
      const space = root.parentElement.clientHeight;
      const go = root.querySelector('.sc-go');
      root.style.setProperty('--air', '0px');
      for (let level = 0; level < 4; level++) {
        root.dataset.fit = level;
        if (go.offsetTop + go.offsetHeight + 4 <= space) break;
      }
      // Share any height left over evenly between the sections.
      const shown = [...root.children].filter(node => node.offsetHeight);
      const last = shown[shown.length - 1];
      if (!last) return;                                        // the screen is closed
      const spare = space - (last.offsetTop + last.offsetHeight) - 6;
      root.style.setProperty('--air', Math.max(0, Math.min(14, Math.floor(spare / (shown.length - 1)))) + 'px');
      fit();
    }
    // Sizes can only be measured once the screen is on the page.
    setTimeout(() => { layout(); window.addEventListener('resize', layout); }, 0);
    return root;
  }
  window.sipCalculator = () => build(CALCULATORS.sip);
  window.swpCalculator = () => build(CALCULATORS.swp);
  window.stpCalculator = () => build(CALCULATORS.stp);
})();
