/* The search filters keep their real <select> (value and change events), but open our own menu
   instead of the system list. */
(function () {
  const ALL = { fundCategoryFilter: 'All categories', fundRiskFilter: 'All risk levels' };
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  let current = null;                                   // { layer, trigger }

  function close(refocus) {
    if (!current) return false;
    const { layer, trigger } = current;
    current = null;
    layer.remove();
    trigger.setAttribute('aria-expanded', 'false');
    trigger.parentElement.classList.remove('open');
    if (refocus) trigger.focus({ preventScroll: true });
    return true;
  }

  function open(select, trigger) {
    close();
    const layer = document.createElement('div');
    layer.className = 'fm-layer';
    const menu = document.createElement('div');
    menu.className = 'fm-menu';
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', select.getAttribute('aria-label'));

    [...select.options].forEach(option => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'fm-option';
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(option.value === select.value));
      const text = document.createElement('span');
      text.textContent = option.value === '' ? ALL[select.id] || option.text : option.text;
      row.append(text);
      row.insertAdjacentHTML('beforeend', TICK);
      row.addEventListener('click', () => {
        const changed = select.value !== option.value;
        select.value = option.value;
        close(true);
        if (!changed) return;
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      menu.append(row);
    });

    layer.append(menu);
    layer.addEventListener('click', event => { if (event.target === layer) close(true); });
    document.body.append(layer);

    // Under its button, at least as wide, and never off the screen.
    const box = trigger.parentElement.getBoundingClientRect();
    const width = Math.max(box.width, 172);
    const middle = box.left + box.width / 2;
    const left = Math.max(10, Math.min(innerWidth - width - 10, middle - width / 2));
    menu.style.width = width + 'px';
    menu.style.left = left + 'px';
    menu.style.top = box.bottom + 8 + 'px';
    menu.style.maxHeight = Math.max(140, innerHeight - box.bottom - 20) + 'px';
    menu.style.setProperty('--notch', middle - left + 'px');

    current = { layer, trigger };
    trigger.setAttribute('aria-expanded', 'true');
    trigger.parentElement.classList.add('open');
    (menu.querySelector('[aria-selected="true"]') || menu.firstElementChild).focus({ preventScroll: true });
  }

  document.querySelectorAll('#searchPage .fund-filter-select').forEach(label => {
    const select = label.querySelector('select');
    if (!select) return;
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'fm-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    const name = () => trigger.setAttribute('aria-label', select.getAttribute('aria-label') + ', ' + select.options[select.selectedIndex].text);
    name();
    select.addEventListener('change', name);
    trigger.addEventListener('focus', name);
    trigger.addEventListener('click', event => { event.preventDefault(); open(select, trigger); });
    label.append(trigger);
  });

  document.addEventListener('keydown', event => {
    if (!current) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close(true); return; }
    if (event.key === 'Tab') { close(true); return; }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const rows = [...current.layer.querySelectorAll('.fm-option')];
    const next = rows.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
    rows[(next + rows.length) % rows.length].focus();
  }, true);
  window.addEventListener('resize', () => close());

  // Android back closes the menu first.
  const back = window.handleBack;
  window.handleBack = function () { return close(true) || (back ? back.apply(this, arguments) : false); };
})();
