/* Keeps the app a fixed window: no zoom, no text selection, no copy, no context menus. Typing into fields still works. */
(function () {
  const stop = e => e.preventDefault();
  const field = node => node && node.closest && node.closest('input,textarea,[contenteditable="true"]');
  ['contextmenu', 'dragstart', 'copy', 'cut'].forEach(type => document.addEventListener(type, stop, true));
  document.addEventListener('selectstart', e => { if (!field(e.target)) e.preventDefault(); }, true);
  // pinch zoom (double-tap zoom is already off through touch-action, and a quick second tap must still count)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(type => document.addEventListener(type, stop, { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0', 'a', 'c', 'x'].includes(e.key.toLowerCase()) && !field(e.target)) e.preventDefault();
  });
})();
