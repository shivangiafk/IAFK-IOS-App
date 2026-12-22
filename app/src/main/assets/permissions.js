/* First launch only: asks what the app may use. Each choice can be allowed or declined, and the app works either way.
   Notifications are a real Android permission; sound and vibration are the app's own switches (also in Settings). */
(function () {
  const KEY = 'iafk-perms-v1';
  const P = window.prefs;
  const native = window.NativePermissions;

  // Order and SIP alerts: only sent if the person allowed them.
  window.pushNotice = (title, text) => {
    try { if (P && P.get('notify') && native && native.notify) native.notify(String(title), String(text || '')); } catch (_) {}
  };
  // Asked again from Settings when notifications are switched on later.
  window.askNotifications = () => new Promise(resolve => {
    if (!native) return resolve(true);
    window.onNotificationsAnswer = granted => resolve(!!granted);
    native.requestNotifications();
  });

  // The twice-a-day motivational notes follow the Notifications switch.
  const syncReminders = () => { try { if (native && native.setReminders) native.setReminders(!!P.get('notify')); } catch (_) {} };
  if (P) {
    const set = P.set;
    P.set = (key, value) => { set(key, value); if (key === 'notify') syncReminders(); };
    syncReminders();
    document.addEventListener('logoutdone', () => window.pushNotice('Signed out', 'You have been signed out safely.'));
  }

  let seen = false;
  try { seen = !!localStorage.getItem(KEY); } catch (_) {}
  if (seen || !P) return;

  const SVG = {
    bell: '<svg viewBox="0 0 24 24"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15L6 17z"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    buzz: '<svg viewBox="0 0 24 24"><rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 8v8M19.5 8v8"/></svg>'
  };
  const ITEMS = [
    { key: 'notify', icon: 'bell', title: 'Notifications', text: 'A heads-up when an order or SIP goes through' },
    { key: 'sound', icon: 'sound', title: 'Sound effects', text: 'Gentle sounds for taps, sliders and receipts' },
    { key: 'haptics', icon: 'buzz', title: 'Vibration', text: 'A small buzz on sliders and keys' }
  ];
  const choice = {};

  const gate = document.createElement('div');
  gate.id = 'permGate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-labelledby', 'pmTitle');
  const cards = ITEMS.map(item => '<section class="pm-card" data-key="' + item.key + '" data-state="">' +
    '<span class="pm-ico" aria-hidden="true">' + SVG[item.icon] + '</span><strong>' + item.title + '</strong><small>' + item.text + '</small>' +
    '<div class="pm-pick" role="group" aria-label="' + item.title + '"><button type="button" class="yes" aria-pressed="false">Allow</button>' +
    '<button type="button" class="no" aria-pressed="false">Not now</button></div></section>').join('');
  gate.innerHTML = '<div class="pm-in"><img class="pm-logo" src="Invest Aaj For Kal - Original Logo Transparent.webp" alt="">' +
    '<h1 id="pmTitle">Before we begin</h1><p class="pm-lead">Choose what Invest Aaj For Kal may use. Choose Allow or Not now for each one to continue. The app works either way, and you can change sound and vibration later in Settings.</p>' +
    cards + '<button type="button" class="pm-all">Allow all</button><button type="button" class="pm-go" aria-disabled="true">Continue</button>' +
    '<p class="pm-foot">We never ask for your camera, location, contacts or files.</p></div>';
  gate.querySelectorAll('.pm-in>*').forEach((node, i) => node.style.setProperty('--i', i));
  document.body.append(gate);
  document.documentElement.classList.add('perm-open');

  const mark = (key, value) => {
    choice[key] = value;
    const card = gate.querySelector('[data-key="' + key + '"]');
    card.dataset.state = value;
    card.querySelector('.yes').setAttribute('aria-pressed', String(value === 'allow'));
    card.querySelector('.no').setAttribute('aria-pressed', String(value === 'deny'));
    refresh();
  };
  const go = gate.querySelector('.pm-go');
  const left = () => ITEMS.filter(item => !choice[item.key]);
  function refresh() {
    const n = left().length;
    go.setAttribute('aria-disabled', String(n > 0));
    go.textContent = n ? (n === ITEMS.length ? 'Choose for each to continue' : n + ' more to choose') : 'Continue';
  }
  refresh();
  function decide(key, value) {
    if (key === 'notify' && value === 'allow' && native) {
      window.onNotificationsAnswer = granted => mark('notify', granted ? 'allow' : 'deny');
      native.requestNotifications();           // Android shows its own Allow / Don't allow box
      return;
    }
    mark(key, value);
  }
  gate.querySelectorAll('.pm-card').forEach(card => {
    const key = card.dataset.key;
    card.querySelector('.yes').addEventListener('click', () => decide(key, 'allow'));
    card.querySelector('.no').addEventListener('click', () => decide(key, 'deny'));
  });
  gate.querySelector('.pm-all').addEventListener('click', () => ITEMS.forEach(item => decide(item.key, 'allow')));
  go.addEventListener('click', () => {
    const open = left();
    if (open.length) {          // every permission needs an answer first: point at the ones still open
      open.forEach(item => {
        const card = gate.querySelector('[data-key="' + item.key + '"]');
        card.classList.remove('pm-nudge'); void card.offsetWidth; card.classList.add('pm-nudge');
      });
      const first = gate.querySelector('[data-key="' + open[0].key + '"]');
      if (first.scrollIntoView) first.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    P.set('sound', choice.sound === 'allow');
    P.set('haptics', choice.haptics === 'allow');
    P.set('notify', choice.notify === 'allow');
    try { localStorage.setItem(KEY, '1'); } catch (_) {}
    if (window.sfx) window.sfx('open');
    gate.classList.add('pm-out');
    setTimeout(() => { gate.remove(); document.documentElement.classList.remove('perm-open'); }, 420);
  });
  // The opening logo is still playing on top; the cards start to appear as it leaves.
  setTimeout(() => gate.classList.add('pm-ready'), 2400);
})();
