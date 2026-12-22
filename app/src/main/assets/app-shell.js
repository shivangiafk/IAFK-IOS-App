// App-level behaviour: Android Back, re-lock and log out.
// Loaded after the inline scripts in index.html and uses their globals.
(function () {
  const byId = id => document.getElementById(id);
  const isActive = id => byId(id).classList.contains('active');
  const lock = byId('appLock');

  // Closes any popup first, then walks back through the screens visited.
  // Returns false when Android should send the app to the background.
  let lastExitPress = 0;
  window.handleBack = function () {
    if (document.querySelector('.logout-exit')) return true;
    if (!ask.hidden) { closeAsk(); return true; }
    if (!lock.hidden) return false;
    if (flows.back()) return true;
    if (countryMenuOpen) { closeCountryMenu(); return true; }
    if (!loginHelpDialog.hidden) { closeLoginHelp(); return true; }
    if (isActive('verifyScreen') || isActive('credentialScreen')) { screen('setup'); return true; }
    if (isActive('setup')) { screen('login'); return true; }
    if (!isActive('home')) return false;
    if (!byId('watchlistDialog').hidden) { closeWatchlistDialog(); return true; }
    if (watchlistEditing) { toggleWatchlistEdit(); return true; }
    if (nav.back()) return true;
    if (window.__ios) return false;   // iPhone has no Back key to press twice
    // Nothing earlier to show: ask for a second press before leaving.
    if (Date.now() - lastExitPress < 2000) { lastExitPress = 0; return false; }
    lastExitPress = Date.now();
    toast('Press back again to leave the app');
    return true;
  };

  function setLocked(locked) {
    byId('flowPage').inert = locked;
    lock.hidden = !locked;
    byId('appLockMessage').textContent = 'Verify it is you to continue.';
    document.querySelector('.device').inert = locked || !byId('flowPage').hidden;
  }

  // Called by Android when the app returns after being in the background.
  window.lockApp = function () {
    if (!isActive('home') || !lock.hidden) return;
    if (document.activeElement) document.activeElement.blur();
    setLocked(true);
  };

  const showAuthResult = window.onNativeAuthResult;
  window.onNativeAuthResult = function (success, mode, message) {
    if (!lock.hidden && success) { setLocked(false); return; }
    // The page toast sits under the lock screen, so show errors on the lock itself.
    if (!lock.hidden) { if (message) byId('appLockMessage').textContent = message; return; }
    showAuthResult(success, mode, message);
  };

  // Logging out always asks first.
  const ask = document.createElement('div');
  ask.className = 'logout-ask'; ask.hidden = true;
  ask.setAttribute('role', 'alertdialog'); ask.setAttribute('aria-modal', 'true');
  ask.setAttribute('aria-labelledby', 'logoutAskTitle'); ask.setAttribute('aria-describedby', 'logoutAskText');
  ask.innerHTML = '<div class="logout-card"><img class="logout-badge" src="logout-coin.webp" alt="" aria-hidden="true"><h2 id="logoutAskTitle">Log out?</h2>' +
    '<p id="logoutAskText">You’ll need to sign in again to see your portfolio.</p>' +
    '<div class="logout-actions"><button type="button" class="logout-stay">Cancel</button>' +
    '<button type="button" class="logout-go">Log out</button></div></div>';
  document.body.append(ask);
  const stay = ask.querySelector('.logout-stay');
  let askedFrom = null, wasInert = [];
  const behind = () => [document.querySelector('.device'), lock];
  function closeAsk(confirmed) {
    if (ask.hidden) return;
    ask.hidden = true;
    behind().forEach((el, i) => { el.inert = wasInert[i]; });
    if (askedFrom && askedFrom.isConnected) askedFrom.focus();
    if (confirmed !== true) document.dispatchEvent(new Event('logoutcancel'));
  }
  window.confirmLogOut = function () {
    if (!ask.hidden) return;
    askedFrom = document.activeElement;
    wasInert = behind().map(el => el.inert);
    behind().forEach(el => { el.inert = true; });
    ask.hidden = false;
    stay.focus();
  };
  stay.addEventListener('click', () => closeAsk());
  ask.addEventListener('click', e => { if (e.target === ask) closeAsk(); });
  ask.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeAsk(); } });
  ask.querySelector('.logout-go').addEventListener('click', () => { closeAsk(true); playExit(); });

  // One line for the way out, a different one each time, in this order.
  const BYE = [
    ['Salary comes and goes.', 'What you invest can stay.'],
    ['You started.', 'Most people are still “thinking about it”.'],
    ['Aaj done.', 'Kal is looking better already.'],
    ['Your money’s on duty.', 'You can clock out.'],
    ['Today’s ₹500 has big plans.', 'Come hear them.'],
    ['One SIP at a time.', 'That’s how big stories start.'],
    ['Future you is keeping score.', 'And cheering.'],
    ['Your goals don’t take days off.', 'Visit them soon.'],
    ['Rich habits look boring.', 'Yours look good on you.'],
    ['Compounding never logs out.', 'Check back on it soon.'],
    ['Seed planted.', 'Come see it grow.'],
    ['Time is your best investor.', 'You brought it in.'],
    ['Dips test nerves.', 'Calm investors come back anyway.'],
    ['Little by little', 'is still the fastest way to begin.'],
    ['Money likes a plan.', 'You just kept yours company.']
  ];
  function nextBye() {
    let turn = 0;
    try { turn = Number(localStorage.getItem('iafk-bye')) || 0; localStorage.setItem('iafk-bye', String((turn + 1) % BYE.length)); } catch (_) {}
    return BYE[turn % BYE.length];
  }

  // The six coin stacks are one picture, cut at the gaps between them so each can climb in turn.
  function stackColumns() {
    const cuts = [0, 126, 238.5, 351, 463.5, 576, 700];
    let html = '';
    for (let n = 0; n < 6; n++) {
      html += '<img class="lx-col" src="bye-stacks.webp" alt="" width="700" height="320" style="--n:' + n +
        ';--l:' + (cuts[n] / 7).toFixed(2) + '%;--r:' + ((700 - cuts[n + 1]) / 7).toFixed(2) + '%">';
    }
    return html;
  }

  // Exit: a dark circle opens from the gold coin, the coin leaves through the right,
  // then the circle closes on the sign-in screen.
  function playExit() {
    const coin = document.querySelector('#profilePage.active .ls-knob');
    const box = coin && coin.getBoundingClientRect();
    const exit = document.createElement('div');
    exit.className = 'logout-exit';
    exit.setAttribute('role', 'status');
    exit.style.setProperty('--ox', box && box.width ? box.left + box.width / 2 + 'px' : '50%');
    exit.style.setProperty('--oy', box && box.width ? box.top + box.height / 2 + 'px' : '80%');
    // The coin lands on a card that holds the line, over coin stacks that keep climbing.
    exit.innerHTML = '<div class="lx-rise" aria-hidden="true">' + '<i>₹</i>'.repeat(9) + '</div>' +
      '<div class="lx-mid"><div class="lx-coin" aria-hidden="true"><img src="logout-coin.webp" alt=""><i class="lx-ring"></i><i class="lx-ring"></i><i class="lx-sheen"></i></div>' +
      '<div class="lx-card">' +
      '<svg class="lx-mark lx-open" viewBox="0 0 44 34" aria-hidden="true"><path d="M19 0C8 5 1 13 1 23c0 6.500 3.800 11 9.300 11 5 0 8.700-3.600 8.700-8.500 0-4.600-3.200-8-7.600-8.300C12.300 12 15.500 8 21 5zM42 0C31 5 24 13 24 23c0 6.500 3.800 11 9.300 11 5 0 8.700-3.600 8.700-8.500 0-4.600-3.200-8-7.600-8.300C35.300 12 38.500 8 44 5z"/></svg>' +
      '<h2></h2><p></p>' +
      '<div class="lx-grow" aria-hidden="true">' + stackColumns() +
      '<img class="lx-line" src="bye-arrow.webp" alt="" width="700" height="320"><i class="lx-spark"></i></div>' +
      '<svg class="lx-mark lx-close" viewBox="0 0 44 34" aria-hidden="true"><path d="M19 0C8 5 1 13 1 23c0 6.500 3.800 11 9.300 11 5 0 8.700-3.600 8.700-8.500 0-4.600-3.200-8-7.600-8.300C12.300 12 15.500 8 21 5zM42 0C31 5 24 13 24 23c0 6.500 3.800 11 9.300 11 5 0 8.700-3.600 8.700-8.500 0-4.600-3.200-8-7.600-8.300C35.300 12 38.500 8 44 5z"/></svg></div>' +
      '<small><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M4.800 8.300l2.300 2.300 4.100-4.600"/></svg>Signed out</small>' +
      '<i class="lx-time" aria-hidden="true"></i><em class="lx-hint">Tap anywhere to continue</em></div>';
    const [head, rest] = nextBye();
    // the headline arrives word by word
    head.split(' ').forEach((word, i) => {
      const span = document.createElement('span');
      span.textContent = word;
      span.style.setProperty('--i', i);
      exit.querySelector('h2').append(i ? ' ' : '', span);
    });
    exit.querySelector('p').textContent = rest;
    document.body.append(exit);
    if (document.activeElement) document.activeElement.blur();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => { window.logOut(); document.dispatchEvent(new Event('logoutdone')); }, still ? 200 : 560);
    // Long enough to read; a tap moves on sooner.
    let gone = false;
    const leave = () => {
      if (gone) return;
      gone = true;
      exit.classList.add('leaving');
      setTimeout(() => exit.remove(), still ? 200 : 500);
    };
    setTimeout(leave, 4200);
    setTimeout(() => exit.addEventListener('click', leave), 900);
  }

  window.logOut = function () {
    setLocked(false);
    flows.close(true);
    flows.resetViews();
    closeWatchlistDialog();
    if (watchlistEditing) toggleWatchlistEdit();
    nav.reset();
    byId('loginPhone').value = '';
    byId('loginOtp').value = '';
    if (document.activeElement) document.activeElement.blur();
    screen('login');
    toast('You have been logged out.');
  };

  byId('appLockUnlock').addEventListener('click', () => {
    // Without the Android bridge (browser preview) there is nothing to verify.
    if (!authenticateWithAndroid(savedChoice || 'device', false)) setLocked(false);
  });
  byId('appLockLogout').addEventListener('click', window.confirmLogOut);
})();

/* A pasted or autofilled number often carries the country code already shown beside the box; drop the repeat.
   Listens in the capture phase so the tidied number is what every other handler sees. Without a "+" or "00" in
   front, only a 12-digit number starting 91 is trimmed, so ten-digit Indian numbers that begin with 91 stay whole. */
document.addEventListener('input', event => {
  const box = event.target;
  if (box.id !== 'loginPhone') return;
  const code = selectedCountry.dial.replace(/\D/g, '');
  const raw = box.value.trim();
  const international = /^(\+|00)/.test(raw);
  let digits = raw.replace(/^(\+|00)/, '').replace(/\D/g, '');
  if (!digits.startsWith(code)) return;
  if (international ? digits.length > code.length + 5 : code === '91' && digits.length === 12) {
    box.value = digits.slice(code.length);
  }
}, true);
