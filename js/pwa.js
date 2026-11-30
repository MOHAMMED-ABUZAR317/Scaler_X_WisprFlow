/* Register the offline shell after the page is ready. */
(function () {
  'use strict';

  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').catch(function (error) {
      console.error('BolBill offline support could not be registered:', error);
    });
  });
})();
