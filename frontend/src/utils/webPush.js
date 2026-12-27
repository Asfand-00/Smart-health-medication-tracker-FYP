/**
 * WEB PUSH HELPER — webPush.js
 * Registers the Service Worker, requests Notification permission, creates a
 * real VAPID Web Push subscription, and syncs it with the backend API.
 * On Android Chrome (with Chrome enabled in Mibro Fit), OS notifications
 * automatically mirror straight to the Mibro Lite smartwatch!
 */

import api from '../api/axios';

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

export const isWebPushSupported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'Notification' in window;

export const isPushManagerSupported = () =>
  isWebPushSupported() && 'PushManager' in window;

export const isSecureOrigin = () =>
  typeof window !== 'undefined' &&
  (window.isSecureContext || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const getPermissionState = () => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission; // 'granted' | 'denied' | 'default'
};

export const registerServiceWorker = async () => {
  if (!isWebPushSupported()) return null;
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  return reg;
};

export const getCurrentSubscription = async () => {
  if (!isPushManagerSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  if (!reg) return null;
  return reg.pushManager.getSubscription();
};

export const detectDeviceName = () => {
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android Chrome (Mibro Fit ready)';
  if (/iPhone|iPad/i.test(ua)) return 'iOS Safari / Home Screen App';
  if (/Edg\//i.test(ua)) return 'Edge Desktop';
  if (/Chrome/i.test(ua)) return 'Chrome Desktop';
  if (/Firefox/i.test(ua)) return 'Firefox Browser';
  return 'Web Browser';
};

export const subscribeToWebPush = async () => {
  if (!isWebPushSupported()) {
    throw new Error('Your browser does not support OS notifications.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notification permission was denied. Allow notifications in browser site settings.');
  }

  const reg = await registerServiceWorker();
  if (!reg || !('pushManager' in reg)) {
    throw new Error('Push Manager is unavailable. Open this app on HTTPS or localhost (Chrome).');
  }

  // Fetch VAPID public key from backend
  const { data } = await api.get('/notifications/web-push/public-key');
  const publicKey = data?.data?.publicKey;
  if (!publicKey) {
    throw new Error('Server VAPID key is not configured yet.');
  }

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  const json = sub.toJSON();
  const res = await api.post('/notifications/web-push/subscribe', {
    subscription: json,
    deviceName: detectDeviceName(),
  });

  return { subscription: json, saved: res.data?.data };
};

export const unsubscribeFromWebPush = async () => {
  const sub = await getCurrentSubscription();
  if (!sub) return false;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  await api.delete('/notifications/web-push/unsubscribe', { data: { endpoint } });
  return true;
};

/** Shows a real OS notification right now via Service Worker (for instant local preview). */
export const showLocalOsNotification = async (formatted) => {
  if (!isWebPushSupported() || Notification.permission !== 'granted') return false;
  const reg = await registerServiceWorker();
  if (!reg) return false;
  await reg.showNotification(formatted.title, {
    body: formatted.body,
    icon: formatted.icon || '/icon-192.svg',
    badge: formatted.badge || '/icon-192.svg',
    vibrate: formatted.vibrate || [200, 100, 200],
    tag: formatted.tag || 'medtracker-preview',
    renotify: true,
    requireInteraction: Boolean(formatted.requireInteraction),
    data: { url: formatted.url || '/smart-reminders' },
    actions: Array.isArray(formatted.actions) ? formatted.actions.slice(0, 2) : [],
  });
  return true;
};
