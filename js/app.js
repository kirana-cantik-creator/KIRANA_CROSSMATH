'use strict';
(function () {
  UI.render();
  setTimeout(() => UI.go(S.onboarded ? 'home' : 'onboarding'), 1300);
  Sound.music();
  document.addEventListener('pointerdown', () => { Sound.unlock(); }, { once: true });
  document.addEventListener('visibilitychange', () => { Sound.music(); if (document.hidden) { Game.persist(); save(); } });
  window.addEventListener('pagehide', save);
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
