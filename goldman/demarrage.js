/* Prépa Goldman Sachs : démarrage (état, thème, navigation, cache hors connexion). */
'use strict';
charger();
appliquerReglages();
addEventListener('hashchange', router);
router();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* hors connexion indisponible : pas grave */ });
}
