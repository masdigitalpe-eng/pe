/* Notificaciones de Punto MAS. Solo recibe avisos y los muestra: no guarda páginas ni datos. Versión 4 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const esPunto = c => /\/punto(\.html)?([?#]|$)/.test(c.url), esStudio = c => esPunto(c) || /\/estudio(\.html)?([?#]|$)/.test(c.url);
const ventanas = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true }), abiertas = () => ventanas().then(l => l.filter(esStudio));
// Le pide a Content Studio que ponga el tono elegido; si no contesta, suena el del equipo
const pide = (c, x) => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = e => r(e.data === true); setTimeout(() => r(false), 900); c.postMessage(x, [m.port2]); });

self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json().data || {}; } catch (_) {}
  const ios = /iphone|ipad|ipod|macintosh/i.test(self.navigator.userAgent) && !/chrome|firefox|edg/i.test(self.navigator.userAgent);
  // En computadora cuenta la ventana en uso: abierta detrás de otro programa no basta
  const tactil = ios && self.navigator.maxTouchPoints > 1 || /android|iphone|ipad|mobile/i.test(self.navigator.userAgent), todas = await ventanas(), est = todas.filter(esStudio), enUso = tactil || ios || todas.some(c => c.focused && (esStudio(c) || /\/punto-mas\.html/.test(c.url)));
  const vista = enUso && est.find(c => c.visibilityState === 'visible');
  // Con Content Studio a la vista basta el aviso dentro de la pantalla. Safari exige mostrar siempre la notificación.
  const dentro = vista && !d.prueba ? await pide(vista, { masPush: d }) : false;
  if (vista && !d.prueba && !ios) return;
  // Cada mensaje del chat es su propia notificación: nunca se repiten los anteriores
  const tag = /^c-/.test(d.tag || '') && d.id ? 'm-' + d.id : d.tag;
  const puesto = !tactil && !ios && est.length ? await pide(est.find(c => c.focused) || est[0], { masTono: 1 }) : false;
  await self.registration.showNotification(d.ti || 'Punto MAS', { body: d.tx || 'Tienes un aviso nuevo en Punto MAS.', tag: tag || undefined, renotify: !!tag, icon: 'icono-mas-192.png', badge: 'icono-aviso.png', lang: 'es', silent: puesto || dentro, data: { id: d.id || '', app: d.app || '' } });
  // Ya sonó y se vio dentro de la app: no hace falta que quede también en el centro de notificaciones
  if (dentro) (await self.registration.getNotifications(tag ? { tag } : {})).filter(n => (n.data || {}).id === (d.id || '')).forEach(n => n.close());
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = (e.notification.data || {}).id || '';
  e.waitUntil((async () => {
    const punto = (e.notification.data || {}).app === 'punto', l = await abiertas(), c = l.find(x => esPunto(x) === punto) || l[0];
    if (c) { c.postMessage({ masAbrir: id }); try { await c.focus(); return; } catch (_) {} }
    await self.clients.openWindow((punto ? 'punto.html' : 'estudio.html') + '#punto=' + encodeURIComponent(id));
  })());
});
