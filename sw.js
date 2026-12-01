// Service Worker: app shell cache + presence push notifications
// الصفحة نفسها دايماً بتتجاب جديدة من النت (عشان التحديثات توصل فوراً)، والنسخة المحفوظة للطوارئ بس
const CACHE = 'attendance-shell-v3';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html']))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-store' }) : fetch(e.request, { cache: 'no-cache' });
  e.respondWith(net.then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))));
});

// تنبيه «تأكيد التواجد» من السيرفر
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Konouz Wood', {
    body: d.body || 'أكّد تواجدك في المعرض', tag: d.tag || 'presence', renotify: true, requireInteraction: true,
    icon: 'icon.svg', badge: 'icon.svg', dir: 'rtl', lang: 'ar', vibrate: [200, 100, 200], data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    for (const w of ws) if ('focus' in w) return w.focus();
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
  }));
});
