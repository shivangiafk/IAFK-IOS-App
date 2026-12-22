/* Watchlist: a plain list. Each row also shows the fund's 1Y (or 1M) return beside the selected period. */
(function () {
  const original = window.renderWatchlist;
  if (typeof original !== 'function') return;
  const fmt = v => v === undefined ? '—' : (v > 0 ? '+' : '') + v.toFixed(2) + '%';
  const tone = v => (v > 0 ? 'up' : v < 0 ? 'down' : '');
  window.renderWatchlist = function () {
    original();
    const period = WATCHLIST_PERIODS[watchlistPeriodIndex];
    const other = period === '1Y' ? '1M' : '1Y';
    const funds = watchlistFunds.slice();
    if (watchlistPeriodIndex > 0) funds.sort((a, b) => (b.returns[period] ?? -999) - (a.returns[period] ?? -999));
    document.querySelectorAll('#watchlistFundList .watchlist-row').forEach((row, idx) => {
      const fund = funds[idx]; if (!fund) return;
      const vals = row.querySelector('.watchlist-values');
      vals.querySelector('small')?.remove();
      const v = fund.returns[other];
      const side = document.createElement('small');
      side.className = 'wl-other ' + tone(v);
      const bb = document.createElement('b'); bb.textContent = fmt(v);
      side.append(document.createTextNode(other + ' '), bb);
      vals.append(side);
      row.querySelector('.watchlist-fund-copy small')?.classList.add('wl-meta');
      const img = row.querySelector('.watchlist-fund-icon');
      if (img) {
        const badge = document.createElement('span');
        badge.className = 'watchlist-fund-icon wl-badge';
        badge.setAttribute('aria-hidden', 'true');
        img.replaceWith(badge);
      }
    });
  };
  window.renderWatchlist();

  // Initials badge on the Add funds picker rows, same as the list.
  const origPicker = window.renderWatchlistPicker;
  if (typeof origPicker === 'function') {
    window.renderWatchlistPicker = function (q) {
      origPicker(q);
      document.querySelectorAll('#watchlistPickerList .watchlist-picker-item').forEach(item => {
        if (item.querySelector('.wl-badge')) return;
        const b = document.createElement('span');
        b.className = 'wl-badge wl-pick-badge'; b.setAttribute('aria-hidden', 'true');
        item.prepend(b);
        const btn = item.querySelector('button');
        if (btn && btn.disabled) item.classList.add('is-added');
        if (btn && /^Add(ed)?$/.test(btn.textContent)) {
          const name = item.querySelector('strong').textContent;
          btn.classList.add('wl-add-badge');
          btn.setAttribute('aria-label', btn.disabled ? name + ' is in your watchlist' : 'Add ' + name + ' to watchlist');
          btn.innerHTML = '<img src="watch-badge.webp" alt="">';
        }
      });
    };
    window.renderWatchlistPicker(document.getElementById('watchlistSearchInput')?.value || '');
  }

  // Deleting asks first.
  const doDelete = window.deleteSelectedWatchlistFunds;
  const dlg = document.createElement('div');
  dlg.id = 'wlConfirm'; dlg.className = 'wl-confirm'; dlg.hidden = true;
  dlg.setAttribute('role', 'alertdialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'wlConfirmTitle');
  dlg.innerHTML = '<div class="wl-confirm-card"><div class="wl-confirm-icon" aria-hidden="true"><svg viewBox="0 0 64 64"><defs><linearGradient id="wlBin" x1="0" x2="1"><stop offset="0" stop-color="#ff9a92"/><stop offset=".45" stop-color="#e2554b"/><stop offset="1" stop-color="#8e241d"/></linearGradient><linearGradient id="wlLid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc1ba"/><stop offset="1" stop-color="#c23b32"/></linearGradient></defs><ellipse cx="32" cy="57" rx="17" ry="3.5" fill="#000" opacity=".45"/><path d="M17 23h30l-2.6 28.5a5 5 0 0 1-5 4.500H24.600a5 5 0 0 1-5-4.500z" fill="url(#wlBin)"/><path d="M26 30v18M32 30v18M38 30v18" stroke="#6d130e" stroke-width="2.600" stroke-linecap="round" opacity=".7"/><g class="wl-lid"><path d="M26 14v-2.500a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3V14" fill="none" stroke="url(#wlLid)" stroke-width="3"/><rect x="13" y="14" width="38" height="8" rx="4" fill="url(#wlLid)"/><rect x="17" y="15.500" width="30" height="2" rx="1" fill="#fff" opacity=".45"/></g></svg></div><h2 id="wlConfirmTitle"></h2><ul id="wlConfirmList"></ul><p id="wlConfirmText"></p><div class="wl-confirm-actions"><button type="button" id="wlConfirmCancel">Cancel</button><button type="button" id="wlConfirmOk">Delete</button></div></div>';
  document.getElementById('watchlistDialog').after(dlg);
  const closeConfirm = () => { dlg.hidden = true; };
  window.closeWatchlistConfirm = closeConfirm;
  dlg.addEventListener('click', e => { if (e.target === dlg) closeConfirm(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) { e.stopImmediatePropagation(); closeConfirm(); } }, true);
  document.getElementById('wlConfirmCancel').onclick = closeConfirm;
  document.getElementById('wlConfirmOk').onclick = () => { closeConfirm(); doDelete(); };
  window.deleteSelectedWatchlistFunds = () => {
    const ids = [...selectedWatchlistIds]; if (!ids.length) return;
    const n = ids.length;
    document.getElementById('wlConfirmTitle').textContent = 'Delete ' + (n === 1 ? '1 scheme?' : n + ' schemes?');
    document.getElementById('wlConfirmText').textContent = n === 1
      ? 'It will be removed from your Watchlist. You can add it again anytime.'
      : 'They will be removed from your Watchlist. You can add them again anytime.';
    const names = watchlistFunds.filter(f => ids.includes(f.id)).map(f => f.name);
    document.getElementById('wlConfirmList').replaceChildren(...names.slice(0, 3).concat(names.length > 3 ? ['+ ' + (names.length - 3) + ' more'] : []).map((name, i) => {
      const li = document.createElement('li'); li.textContent = name; if (i === 3) li.className = 'more'; return li;
    }));
    document.getElementById('wlConfirmOk').textContent = n === 1 ? 'Delete' : 'Delete ' + n;
    dlg.hidden = false;
    document.getElementById('wlConfirmCancel').focus();
  };
})();
