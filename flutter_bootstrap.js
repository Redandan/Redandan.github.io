/* The Flutter application is gone. Only a document cached from an earlier
 * release asks for this file: drop its worker and caches, then load the address
 * again, which serves the current page. Sign-in storage is left alone. */
(async () => {
  'use strict';
  // Once per tab: a server that still answers with the old page must not loop.
  try {
    if (sessionStorage.getItem('agora_flutter_retired')) return;
    sessionStorage.setItem('agora_flutter_retired', '1');
  } catch (_) { return; }
  try {
    const registrations = await navigator.serviceWorker?.getRegistrations() ?? [];
    await Promise.all(registrations
      .filter(registration => [registration.active, registration.waiting, registration.installing]
        .every(worker => !worker || new URL(worker.scriptURL).pathname === '/flutter_service_worker.js'))
      .map(registration => registration.unregister()));
    const names = await globalThis.caches?.keys() ?? [];
    await Promise.all(names
      .filter(name => !name.startsWith('agora-buyer-static:') &&
        (name.startsWith('agora-') || ['flutter-app-cache', 'flutter-temp-cache', 'flutter-app-manifest'].includes(name)))
      .map(name => caches.delete(name)));
  } catch (_) {}
  location.reload();
})();
