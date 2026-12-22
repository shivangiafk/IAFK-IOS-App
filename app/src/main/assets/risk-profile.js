/* Risk profile: four levels shared by the Profile screen and every scheme.
   The person's pick is kept on this phone only. */
(function () {
  const KEY = 'iafk-risk-profile-v1';
  const levels = [
    { id: 'conservative', name: 'Conservative', blurb: 'Steady growth. You prefer small swings, even if returns are lower.' },
    { id: 'moderate', name: 'Moderate', blurb: 'A balance. You can handle some ups and downs for better growth.' },
    { id: 'aggressive', name: 'Aggressive', blurb: 'Growth first. You accept big swings over a few years.' },
    { id: 'very-aggressive', name: 'Very Aggressive', blurb: 'Highest growth. You can stay calm through steep falls.' }
  ];
  const rank = name => levels.findIndex(l => l.name === name);
  let current = '';
  // Kept twice: in the page's storage and, on the phone, in the app's own storage (which survives a swipe-away).
  const stored = () => { try { return localStorage.getItem(KEY); } catch (_) { return ''; } };
  const nativeStored = () => { try { return window.NativeStore ? NativeStore.get(KEY) : ''; } catch (_) { return ''; } };
  { const v = nativeStored() || stored(); if (rank(v) >= 0) current = v; }

  window.riskProfile = {
    levels,
    rank,
    get: () => current,
    set(name) {
      if (rank(name) < 0) return;
      current = name;
      try { localStorage.setItem(KEY, name); } catch (_) {}
      try { if (window.NativeStore) NativeStore.put(KEY, name); } catch (_) {}
      paintProfile(); paintScheme();
    }
  };

  const meter = (host, index) => host && [...host.children].forEach((bar, i) => { bar.className = index >= 0 && i <= index ? 'on' : ''; });

  function paintProfile() {
    const sub = document.getElementById('prRiskSub'), bars = document.getElementById('prRiskMeter'), tile = bars && bars.closest('.pr-risk-tile');
    if (!sub) return;
    const index = rank(current);
    sub.textContent = index >= 0 ? current : 'Not set yet';
    meter(bars, index);
    if (tile) tile.dataset.risk = index >= 0 ? levels[index].id : '';
  }

  // Scheme details: the level sits in the header beside Category, coloured by level. Under the header, one line
  // says how it compares with the person's profile (only once they have picked one).
  function paintScheme() {
    const chip = document.getElementById('schemeRisk');
    if (!chip) return;
    const index = rank(chip.textContent.trim());
    chip.dataset.risk = index >= 0 ? levels[index].id : '';
    chip.hidden = index < 0;
    const hero = chip.closest('.scheme-hero');
    let fit = document.getElementById('schemeRiskFit');
    if (!fit && hero) { fit = document.createElement('p'); fit.id = 'schemeRiskFit'; fit.className = 'rk-fit'; hero.after(fit); }
    if (!fit) return;
    const mine = rank(current);
    fit.hidden = index < 0 || mine < 0;
    if (fit.hidden) return;
    fit.dataset.fit = index === mine ? 'match' : index < mine ? 'lower' : 'higher';
    fit.textContent = index === mine ? 'Matches your ' + current + ' risk profile'
      : index < mine ? 'Lower risk than your ' + current + ' profile'
      : 'Higher risk than your ' + current + ' profile';
  }

  function start() {
    paintProfile();
    const value = document.getElementById('schemeRisk');
    if (value) { new MutationObserver(paintScheme).observe(value, { childList: true, characterData: true, subtree: true }); paintScheme(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
