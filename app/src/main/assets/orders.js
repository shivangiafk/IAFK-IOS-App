/* Orders screen: a summary of the monthly commitment, then SIPs, new orders and past transactions as three tabs.
   flows.js owns the data; this file only draws it. */
(function () {
  let tab = 0;                       // remembered while the app is open, so Pause doesn't jump you elsewhere

  const el = (tag, cls, ...kids) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...kids.filter(kid => kid !== null && kid !== undefined && kid !== false));
    return node;
  };
  const art = (src, cls) => { const img = el('img', cls); img.src = src; img.alt = ''; return img; };
  const press = (cls, label, run) => { const b = el('button', cls, label); b.type = 'button'; b.addEventListener('click', run); return b; };
  const fact = (term, value) => el('div', '', el('dt', '', term), el('dd', '', value));
  const nothing = text => el('p', 'od-empty', art('scheme-icons/key-metrics.png', ''), text);

  window.ordersTab = i => { tab = i; };

  window.ordersView = function (o) {
    const { money, dateText } = o;
    const active = o.sips.filter(sip => !sip.paused);
    const paused = o.sips.length - active.length;
    const monthly = Math.round(active.reduce((sum, sip) => sum + window.sipMonthly(sip), 0));
    const next = active.length ? Math.min(...active.map(sip => o.nextDate(sip))) : null;

    const hero = el('div', 'od-hero',
      el('div', 'od-hero-top',
        el('div', '', el('span', 'od-caption', 'Monthly SIP amount'), el('strong', 'od-total', money(monthly))),
        art('scheme-icons/key-metrics.png', 'od-hero-art')),
      el('dl', 'od-facts',
        fact('Active', String(active.length)),
        fact('Paused', String(paused)),
        fact('Next instalment', next ? dateText(next) : '—')));

    function sipCard(sip) {
      const due = sip.paused ? null : new Date(o.nextDate(sip));
      const card = el('article', 'od-sip' + (sip.paused ? ' paused' : ''),
        el('div', 'od-sip-top',
          el('div', 'od-date',
            el('b', '', due ? String(due.getDate()).padStart(2, '0') : '❙❙'),
            el('span', '', due ? due.toLocaleDateString('en-IN', { month: 'short' }) : 'Paused')),
          el('div', 'od-name',
            el('h3', '', sip.fund),
            el('span', 'od-status', sip.paused ? 'Paused' : 'Active'))),
        el('div', 'od-amount',
          el('div', '', el('strong', '', money(sip.amount)), el('small', '', ' ' + window.sipFreq(sip).per)),
          el('span', '', due ? 'Next on ' + dateText(due.getTime()) : 'No instalment while paused')),
        el('div', 'od-actions',
          press('od-btn ' + (sip.paused ? 'gold' : 'dark'), sip.paused ? '▶  Resume SIP' : '❙❙  Pause SIP', () => o.onToggle(sip)),
          press('od-btn stop', 'Stop SIP', () => o.onStop(sip))));
      return card;
    }

    const orderCard = order => el('article', 'od-row',
      art(order.type === 'Redeem' ? 'scheme-icons/xirr.png' : 'scheme-icons/units.png', 'od-row-art'),
      el('div', 'od-row-copy',
        el('h3', '', order.fund),
        el('span', 'od-sub', (order.type === 'Redeem' ? 'Redemption' : order.type === 'SIP' ? 'SIP' + (order.freq ? ' · ' + window.sipFreq({ freq: order.freq }).label : '') : 'Investment') + ' · ' + dateText(order.time)),
        el('span', 'od-sub', 'Ref ' + order.id)),
      el('div', 'od-row-end',
        el('strong', order.type === 'Redeem' ? 'out' : '', money(order.amount, order.type === 'Redeem' ? 2 : 0)),
        el('span', 'od-status wait', order.status.replace(' (demo)', ''))));

    const pastCard = t => el('article', 'od-row',
      art(t.type === 'Redeemed' ? 'scheme-icons/xirr.png' : 'scheme-icons/units.png', 'od-row-art'),
      el('div', 'od-row-copy', el('h3', '', t.type), el('span', 'od-sub', t.date), el('span', 'od-sub', t.detail)),
      el('div', 'od-row-end', el('strong', t.type === 'Redeemed' ? 'out' : '', t.amount)));

    const panels = [
      () => o.sips.length ? o.sips.map(sipCard) : [nothing('You have no SIPs right now.')],
      () => o.orders.length ? o.orders.map(orderCard) : [nothing('No orders yet.')],
      () => [el('p', 'od-folio', o.holding.name + ' · Folio ' + o.holding.folio), ...o.history.map(pastCard)]
    ];

    const list = el('div', 'od-list');
    // Same build as the SIPs filter: the slanted rail carries the slanted gold slider, the buttons sit above it, unslanted.
    const pill = el('i', 'od-pill');
    const tabs = el('div', 'od-tabs', el('span', 'od-rail', pill));
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Choose what to see');
    const TAB_ICONS = ['M3.5 10.5A8.6 8.6 0 0 1 19.2 7.2M20 2.8v4.8h-4.8M20.5 13.5a8.6 8.6 0 0 1-15.7 3.3M4 21.2v-4.8h4.8', 'M6 3h9l4 4v14H6zM15 3v4h4M9 14h6M12 11v6', 'M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5M3.5 3.5v5h5M12 7.5V12l3 2'];
    const labels = [['SIPs', o.sips.length], ['New orders', o.orders.length], ['History', o.history.length]];
    const buttons = labels.map(([label, count], i) => {
      const b = press('od-tab', '', () => { if (tab !== i) show(i, true); });
      const ico = el('span', 'od-ico');
      ico.setAttribute('aria-hidden', 'true');
      ico.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + TAB_ICONS[i] + '"/></svg>';
      b.append(ico, el('span', 'od-label', label), el('i', '', String(count)));
      return b;
    });
    tabs.append(...buttons);

    function show(i, animate) {
      tab = i;
      pill.classList.remove('shine'); void pill.offsetWidth; pill.classList.add('shine');
      tabs.style.setProperty('--i', i);
      buttons.forEach((b, n) => { b.classList.toggle('selected', n === i); b.setAttribute('aria-pressed', String(n === i)); });
      list.replaceChildren(...panels[i]());
      [...list.children].forEach((node, n) => node.style.setProperty('--n', Math.min(n, 6)));
      list.classList.toggle('enter', animate);
    }
    show(tab, false);

    return el('div', 'od', el('div', 'pf-aura od-aura', hero), tabs, list);
  };
})();
