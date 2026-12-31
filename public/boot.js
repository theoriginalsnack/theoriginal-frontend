// Runs before first paint (tiny, render-blocking on purpose; an external file so the CSP needs no 'unsafe-inline').
// The static home hero in index.html is only for "/": hide it everywhere else, and reserve
// the "not accepting orders" bar's height on home so nothing shifts when React mounts.
(function () {
  var h = document.documentElement;
  if (location.pathname === '/') {
    if (h.getAttribute('data-orders-open') !== 'true') h.classList.add('has-announce');
  } else {
    h.classList.add('no-shell');
  }
})();
