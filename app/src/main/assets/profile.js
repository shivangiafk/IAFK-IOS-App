/* Profile: fill the three figures from the rest of the app each time the page opens. */
(function () {
  const page = document.getElementById('profilePage');
  const reports = document.getElementById('reportsPage');
  if (!page) return;

  // Reports: the summary card mirrors the figures on the Portfolio tab.
  function fillReports() {
    const legend = document.querySelectorAll('.pf-legend dd');
    document.getElementById('rpValue').textContent = document.querySelector('.pf-total').textContent;
    document.getElementById('rpInvested').textContent = legend[0].textContent;
    document.getElementById('rpReturns').textContent = legend[1].firstChild.textContent.trim();
  }
  new MutationObserver(() => { if (reports.classList.contains('active')) fillReports(); })
    .observe(reports, { attributes: true, attributeFilter: ['class'] });
  fillReports();
  function fill() {
    document.getElementById('prPortfolio').textContent = document.querySelector('.pf-total').textContent;
    document.getElementById('prSips').textContent = document.getElementById('sipActiveCount').textContent;
    document.getElementById('prWatch').textContent = String(watchlistFunds.length);
  }
  new MutationObserver(() => { if (page.classList.contains('active')) fill(); })
    .observe(page, { attributes: true, attributeFilter: ['class'] });
  fill();
})();
