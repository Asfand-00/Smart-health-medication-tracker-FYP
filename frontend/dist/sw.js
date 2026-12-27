/**
 * MedTracker Service Worker — sw.js
 * Handles REAL OS Web Push Notifications (Chrome/Android/Edge/Desktop).
 * Because Mibro Fit mirrors Android OS notifications to Mibro Lite, any push
 * displayed by this Service Worker vibrates and renders on the smartwatch too.
 */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: '💊 MedTracker Alert',
    body: 'Time to check your medication schedule.',
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    vibrate: [200, 100, 200],
    tag: 'medtracker-default',
    renotify: true,
    requireInteraction: false,
    url: '/notifications',
    actions: [{ action: 'open', title: 'Open App' }],
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon || '/icon-192.svg',
    badge: payload.badge || '/icon-192.svg',
    vibrate: Array.isArray(payload.vibrate) ? payload.vibrate : [200, 100, 200],
    tag: payload.tag || 'medtracker-alert',
    renotify: Boolean(payload.renotify),
    requireInteraction: Boolean(payload.requireInteraction),
    timestamp: payload.timestamp || Date.now(),
    data: {
      url: payload.url || '/notifications',
      notificationId: payload.notificationId,
      type: payload.type,
    },
    actions: Array.isArray(payload.actions) ? payload.actions.slice(0, 2) : [],
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  let targetUrl = data.url || '/notifications';
  if (event.action === 'taken' || event.action === 'later') {
    targetUrl = '/smart-reminders';
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
