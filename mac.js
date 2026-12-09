// The Mac download: the first-launch note opens first; its button starts the download.
const macLink = document.getElementById('download-mac');
const macNote = document.getElementById('mac-dialog');
const macGo = document.getElementById('mac-go');

if (macLink && macNote && typeof macNote.showModal === 'function') {
  macLink.setAttribute('aria-haspopup', 'dialog');
  macLink.addEventListener('click', (event) => {
    if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    macNote.showModal();
  });
  macNote.addEventListener('click', (event) => {
    if (event.target === macNote) macNote.close();
  });
}

// Counts with the other downloads. If the note could not open, the button itself is the download.
function countMacDownload() {
  if (!window.fetch) return;
  fetch('https://count.cookaudio.app/hit', { method: 'POST', keepalive: true }).catch(() => {});
}
if (macGo) macGo.addEventListener('click', countMacDownload);
if (macLink && !(macNote && typeof macNote.showModal === 'function')) macLink.addEventListener('click', countMacDownload);
