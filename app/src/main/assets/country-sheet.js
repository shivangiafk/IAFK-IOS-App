/* Adds a title to the country sheet. */
(function () {
  const menu = document.getElementById('countryMenu');
  if (!menu || menu.querySelector('.country-title')) return;
  const h = document.createElement('div');
  h.className = 'country-title';
  h.innerHTML = '<strong>Select country</strong><span>Choose your calling code</span>';
  const bar = menu.querySelector('.country-picker-toolbar');
  menu.insertBefore(h, bar);
})();
