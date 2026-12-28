/* Notificaciones de Punto MAS. Solo recibe avisos y los muestra: no guarda páginas ni datos. Versión 2 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const esStudio = c => /\/estudio(\.html)?([?#]|$)/.test(c.url);
const ventanas = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true }), abiertas = () => ventanas().then(l => l.filter(esStudio));
// Le pide a Content Studio que ponga el tono elegido; si no contesta, suena el del equipo
const pideTono = c => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = e => r(e.data === true); setTimeout(() => r(false), 700); c.postMessage({ masTono: 1 }, [m.port2]); });

self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json().data || {}; } catch (_) {}
  const ios = /iphone|ipad|ipod|macintosh/i.test(self.navigator.userAgent) && !/chrome|firefox|edg/i.test(self.navigator.userAgent);
  // En computadora cuenta la ventana en uso: abierta detrás de otro programa no basta
  const tactil = ios && self.navigator.maxTouchPoints > 1 || /android|iphone|ipad|mobile/i.test(self.navigator.userAgent), todas = await ventanas(), est = todas.filter(esStudio), enUso = tactil || todas.some(c => c.focused && (esStudio(c) || /\/punto-mas\.html/.test(c.url)));
  const vista = enUso && est.find(c => c.visibilityState === 'visible');
  // Con Content Studio a la vista basta el aviso dentro de la pantalla. Safari exige mostrar siempre la notificación.
  if (vista && !d.prueba) { vista.postMessage({ masPush: d }); if (!ios) return; }
  let texto = d.tx || 'Tienes un aviso nuevo en Punto MAS.';
  if (d.tag) try { const a = (await self.registration.getNotifications({ tag: d.tag }))[0]; if (a && a.body) texto = a.body.split('\n').slice(-3).concat(texto).join('\n'); } catch (_) {}
  const puesto = !tactil && !ios && est.length ? await pideTono(est.find(c => c.focused) || est[0]) : false;
  await self.registration.showNotification(d.ti || 'Punto MAS', { body: texto, tag: d.tag || undefined, renotify: !!d.tag, icon: 'icono-mas-192.png', badge: 'icono-aviso.png', lang: 'es', silent: puesto || !!(vista && !d.prueba), data: { id: d.id || '' } });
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
