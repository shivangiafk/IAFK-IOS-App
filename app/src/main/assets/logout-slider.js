/* Slide to log out. Dragging the gold knob to the end asks for confirmation. The coin wipes the words away and waits at the end;
   it only returns if you cancel.
   A plain tap only nudges it, so a stray touch does nothing. Keyboard and screen readers can press it. */
(function () {
  const track = document.querySelector('#profilePage .logout-slide');
  if (!track) return;
  const knob = track.querySelector('.ls-knob');
  const words = track.querySelector('.ls-words');
  let startX = null, x = 0, moved = false;
  const max = () => track.clientWidth - knob.offsetWidth;
  const set = v => {
    x = Math.max(0, Math.min(max(), v));
    track.style.setProperty('--x', x + 'px');
    // everything left of the coin is gone, so the words never show behind or beyond it
    words.style.clipPath = `inset(0 0 0 ${x ? x + knob.offsetWidth * .86 : 0}px)`;
    words.style.opacity = max() ? Math.min(1, (1 - x / max()) * 1.6) : 1;
  };
  const rest = () => { startX = null; track.classList.remove('dragging'); set(0); };

  const commit = () => { startX = null; track.classList.remove('dragging'); set(max()); window.confirmLogOut(); };
  document.addEventListener('logoutcancel', rest);
  document.addEventListener('logoutdone', rest);

  knob.addEventListener('pointerdown', e => {
    startX = e.clientX - x; moved = false;
    track.classList.add('dragging');
    knob.setPointerCapture(e.pointerId);
  });
  knob.addEventListener('pointermove', e => {
    if (startX === null) return;
    const v = e.clientX - startX;
    if (Math.abs(v) > 4) moved = true;
    set(v);
  });
  knob.addEventListener('pointerup', () => {
    if (startX === null) return;
    const done = x >= max() * .86;
    if (done) { window.sfx && window.sfx('slide'); commit(); return; }
    rest();
    if (!moved) { track.classList.remove('nudge'); void track.offsetWidth; track.classList.add('nudge'); }
  });
  knob.addEventListener('pointercancel', rest);
  // detail is 0 when the press came from a keyboard or a screen reader, not a finger
  knob.addEventListener('click', e => { if (e.detail === 0) commit(); });
})();
