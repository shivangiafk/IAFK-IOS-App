/* A mechanical picker wheel: rows ride a drum, tilting away above and below a gold-edged window.
   window.drum({ label, items: [{ value, text }], value, onPick }) returns the element; .drumSet(items, value) reloads it.
   The wheel moves itself so it can be geared up: a drag travels further than the finger, a flick spins several rows,
   and it lands on a row quickly. `pos` is the row in the window, fractional while moving. */
(function () {
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Long wheels (dates, months) are geared up; short ones stay near finger speed so they are easy to land.
  const gearing = n => n > 10 ? { gain: 1.7, throw: 190 } : { gain: 1.1, throw: 90 };
  let uid = 0;
  window.drum = function ({ label, items, value, onPick }) {
    const root = document.createElement('div');
    root.className = 'drum';
    root.innerHTML = '<small class="drum-label"></small><div class="drum-case"><div class="drum-face" role="listbox" tabindex="0"></div></div>';
    const tag = root.firstChild, face = root.querySelector('.drum-face'), id = 'drum' + (++uid);
    let list = [], at = 0, pos = 0, aim = 0, frame = 0, passing = 0;
    const row = () => (face.firstElementChild && face.firstElementChild.offsetHeight) || 32;
    const clamp = i => Math.max(0, Math.min(list.length - 1, i));

    function paint() {
      const h = row();
      [...face.children].forEach((el, i) => {
        const d = i - pos, a = Math.abs(d);
        el.style.visibility = a > 1.9 ? 'hidden' : '';
        if (a > 1.9) return;
        el.style.transform = 'translateY(' + (d * h) + 'px) perspective(220px) translateZ(' + (-a * a * 5) + 'px) rotateX(' + (-d * 34) + 'deg)';
        el.style.opacity = Math.max(.2, 1 - a * .3);
      });
      const i = clamp(Math.round(pos));
      if (i !== passing) { passing = i; mark(i); if (navigator.vibrate) navigator.vibrate(4); }
    }
    function mark(i) {
      [...face.children].forEach((el, n) => { el.classList.toggle('on', n === i); el.setAttribute('aria-selected', String(n === i)); });
      if (face.children[i]) face.setAttribute('aria-activedescendant', face.children[i].id);
    }
    function commit() {
      const i = clamp(Math.round(pos));
      if (i === at || !face.isConnected) return;
      at = i;
      root.classList.remove('set'); void root.offsetWidth; root.classList.add('set');
      onPick(list[i].value);
    }
    const halt = () => { cancelAnimationFrame(frame); frame = 0; };
    // Roll to row i, easing out; longer trips take a little longer, never more than a third of a second.
    function turn(i) {
      halt();
      aim = clamp(i);
      const from = pos, dist = aim - from;
      const time = calm() || !dist ? 0 : Math.min(400, 170 + Math.abs(dist) * 22);
      let began = 0;
      const step = now => {
        began = began || now;
        const p = time ? Math.min(1, (now - began) / time) : 1;
        const back = Math.abs(dist) < 6 ? .9 : .4, q = p - 1;
        pos = from + dist * (1 + (back + 1) * q * q * q + back * q * q);
        paint();
        if (p < 1) frame = requestAnimationFrame(step); else { frame = 0; commit(); }
      };
      if (time) frame = requestAnimationFrame(step); else step(0);
    }

    face.addEventListener('pointerdown', e => {
      if (list.length < 2 || e.button > 0) return;
      e.preventDefault();
      face.focus({ preventScroll: true });
      halt();
      const y0 = e.clientY, p0 = pos, h = row(), gear = gearing(list.length);
      let moved = false, speed = 0, lastY = y0, lastT = e.timeStamp;
      try { face.setPointerCapture(e.pointerId); } catch (err) {}
      const move = ev => {
        if (ev.pointerId !== e.pointerId) return;
        if (Math.abs(ev.clientY - y0) > 4) moved = true;
        if (!moved) return;
        const dt = Math.max(1, ev.timeStamp - lastT);
        speed = .7 * ((lastY - ev.clientY) / h * gear.gain / dt) + .3 * speed;
        lastY = ev.clientY; lastT = ev.timeStamp;
        pos = Math.max(-.35, Math.min(list.length - .65, p0 + (y0 - ev.clientY) / h * gear.gain));
        paint();
      };
      const up = ev => {
        if (ev.pointerId !== e.pointerId) return;
        face.removeEventListener('pointermove', move); face.removeEventListener('pointerup', up); face.removeEventListener('pointercancel', up);
        if (moved) { turn(Math.round(pos + (ev.timeStamp - lastT < 90 ? speed * gear.throw : 0))); return; }
        // A tap: roll to the row tapped, or on to the next if it is the chosen one.
        const box = face.getBoundingClientRect();
        const i = clamp(Math.round(pos) + Math.round((ev.clientY - box.top - box.height / 2) / h));
        turn(i === at ? (i + 1) % list.length : i);
      };
      face.addEventListener('pointermove', move); face.addEventListener('pointerup', up); face.addEventListener('pointercancel', up);
    });
    // Each notch of a mouse wheel moves a row; a hard spin moves several.
    face.addEventListener('wheel', e => {
      if (list.length < 2) return;
      e.preventDefault();
      const rows = Math.sign(e.deltaY) * Math.max(1, Math.min(4, Math.round(Math.abs(e.deltaY) / 60)));
      turn((frame ? aim : Math.round(pos)) + rows);
    }, { passive: false });
    face.addEventListener('keydown', e => {
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (step) { e.preventDefault(); e.stopPropagation(); turn((frame ? aim : at) + step); }
    });
    // A screen reader activates a row with a click that has no pointer behind it.
    face.addEventListener('click', e => { const el = e.target.closest('.drum-row'); if (el && e.detail === 0) turn(+el.dataset.i); });

    root.drumSet = (next, chosen, name) => {
      halt();
      root.classList.remove('set');
      list = next;
      if (name) { tag.textContent = name; face.setAttribute('aria-label', name); }
      at = aim = passing = pos = Math.max(0, list.findIndex(x => x.value === chosen));
      face.replaceChildren(...list.map((x, i) => {
        const el = document.createElement('div');
        el.className = 'drum-row' + (x.value == null ? ' blank' : '');
        el.id = id + '-' + i;
        el.dataset.i = i;
        el.setAttribute('role', 'option');
        el.textContent = x.text;
        return el;
      }));
      root.classList.toggle('locked', list.length < 2);
      mark(at);
      paint();
      requestAnimationFrame(paint);   // again once it has a size
    };
    new (window.ResizeObserver || class { observe() {} })(() => paint()).observe(face);
    root.drumSet(items, value, label);
    return root;
  };
})();
