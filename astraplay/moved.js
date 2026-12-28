// Keeps old preset links working, and offers the copy already installed on this device, if there is one.
document.getElementById('new-home').search = location.search;
if (window.caches && navigator.serviceWorker) {
  caches.match(new URL('active', location.href), { cacheName: 'astraplay-install-state' })
    .then((found) => { if (found) document.getElementById('old-player').hidden = false; })
    .catch(() => {});
}
