/* Notificaciones de Punto MAS. Solo recibe avisos y los muestra: no guarda páginas ni datos. Versión 1 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const esStudio = c => /\/estudio(\.html)?([?#]|$)/.test(c.url);
const abiertas = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.filter(esStudio));

self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json().data || {}; } catch (_) {}
  const ios = /iphone|ipad|ipod|macintosh/i.test(self.navigator.userAgent) && !/chrome|firefox|edg/i.test(self.navigator.userAgent);
  const vista = (await abiertas()).find(c => c.visibilityState === 'visible');
  // Con Content Studio a la vista basta el aviso dentro de la pantalla. Safari exige mostrar siempre la notificación.
  if (vista && !d.prueba) { vista.postMessage({ masPush: d }); if (!ios) return; }
  let texto = d.tx || 'Tienes un aviso nuevo en Punto MAS.';
  if (d.tag) try { const a = (await self.registration.getNotifications({ tag: d.tag }))[0]; if (a && a.body) texto = a.body.split('\n').slice(-3).concat(texto).join('\n'); } catch (_) {}
  await self.registration.showNotification(d.ti || 'Punto MAS', { body: texto, tag: d.tag || undefined, renotify: !!d.tag, icon: 'icono-mas-192.png', badge: 'icono-aviso.png', lang: 'es', silent: !!(vista && !d.prueba), data: { id: d.id || '' } });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = (e.notification.data || {}).id || '';
  e.waitUntil((async () => {
    const c = (await abiertas())[0];
    if (c) { c.postMessage({ masAbrir: id }); try { await c.focus(); return; } catch (_) {} }
    await self.clients.openWindow('estudio.html#punto=' + encodeURIComponent(id));
  })());
});
