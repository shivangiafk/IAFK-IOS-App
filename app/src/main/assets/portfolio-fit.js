/* Keeps large amounts (lakhs, crores) inside their boxes across the app.
   Each figure shrinks only as far as it needs to; ordinary amounts keep their full size.
   Runs on load, on resize, when text changes and after taps. */
(function () {
  var TARGETS = [
    ['.pf-total', 22], ['.pf-legend dd', 11], ['.pf-day b', 10], ['#metricValue', 14],
    ['.monthly-total', 20], ['.sip-total-facts dd', 10], ['.sip-card-copy span', 12],
    ['.scheme-extra-metrics strong', 11], ['.investment-current-card>strong', 20], ['#schemeNav', 11], ['#schemeXirr', 11], ['#schemeUnits', 11]
  ];
  function inner(box) {
    var cs = getComputedStyle(box);
    return box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  }
  function fit(el, min) {
    if (!el.offsetParent) return;
    el.style.removeProperty('font-size');
    var size = parseFloat(getComputedStyle(el).fontSize);
    var box = el.parentElement;
    var avail = el.matches('.investment-current-card>strong') ? el.clientWidth : inner(box);
    while (el.scrollWidth > avail + 0.5 && size > min) { size -= 0.5; el.style.setProperty('font-size', size + 'px', 'important'); }
  }
  var pending = 0;
  function run() {
    pending = 0;
    TARGETS.forEach(function (t) { document.querySelectorAll(t[0]).forEach(function (el) { fit(el, t[1]); }); });
  }
  function schedule() { if (!pending) pending = requestAnimationFrame(run); }
  new MutationObserver(schedule).observe(document.body, { childList: true, characterData: true, subtree: true });
  window.addEventListener('resize', schedule);
  document.addEventListener('click', function () { setTimeout(schedule, 60); });
  setTimeout(run, 100);
})();
