/* Makes the planner installable when it runs on its own site or on your PC. */
let installer = null;
if (!window.claude?.use && 'serviceWorker' in navigator && /^http/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear saved entries
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (route === 'atelier' && !$('#modal').open) render(); });
addEventListener('appinstalled', () => { installer = null; toast('RayHan is installed'); });
ACT.install = async () => { if (!installer) return; installer.prompt(); await installer.userChoice; installer = null; render(); };
