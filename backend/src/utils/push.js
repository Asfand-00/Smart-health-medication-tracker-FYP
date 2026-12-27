/**
 * PUSH UTILITY — push.js
 * =======================
 * Dispatches OS push notifications formatted for Phone + Smartwatch (Mibro Lite
 * via Mibro Fit OS notification mirroring) to BOTH:
 *   1. Web Push subscriptions (Chrome / Android / Edge / Desktop Service Worker)
 *   2. Expo Push tokens (React Native mobile app)
 *
 * Expired / invalid tokens are pruned automatically.
 */

const { Expo } = require("expo-server-sdk");
const webpush = require("web-push");
const PushToken = require("../features/notification/pushToken.model");
const SystemConfig = require("../features/admin/systemConfig.model");
const { formatForPush } = require("../features/notification/notificationTemplates");

const expo = new Expo();
let vapidReady = false;
let cachedPublicKey = "";

const ensureVapid = async () => {
  if (vapidReady && cachedPublicKey) return cachedPublicKey;

  let publicKey = process.env.VAPID_PUBLIC_KEY;
  let privateKey = process.env.VAPID_PRIVATE_KEY;
  let subject = process.env.VAPID_SUBJECT || "mailto:alerts@medtracker.com";

  if (!publicKey || !privateKey) {
    const config = await SystemConfig.getConfig(true);
    if (config.vapid?.publicKey && config.vapid?.privateKey) {
      publicKey = config.vapid.publicKey;
      privateKey = config.vapid.privateKey;
      subject = config.vapid.subject || subject;
    } else {
      const generated = webpush.generateVAPIDKeys();
      publicKey = generated.publicKey;
      privateKey = generated.privateKey;
      config.vapid = { publicKey, privateKey, subject };
      await config.save();
      SystemConfig.invalidateCache();
    }
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  cachedPublicKey = publicKey;
  vapidReady = true;
  return publicKey;
};

const getVapidPublicKey = async () => ensureVapid();

const sendPush = async ({
  userId,
  title,
  body,
  data = {},
  priority = "default",
  type = "system",
  metadata = {},
  templateId = "watch_compact",
  watchMode = true,
  vibrationEnabled = true,
}) => {
  const tokens = await PushToken.find({ userId });
  if (tokens.length === 0) {
    return { sent: 0, skipped: true, reason: "no device tokens" };
  }

  const normalizedPriority =
    priority === "high" || priority === "critical" || priority === "low" ? priority : "normal";

  const formatted = formatForPush({
    templateId,
    type,
    title,
    message: body,
    priority: normalizedPriority,
    watchMode,
    vibrationEnabled,
    metadata,
  });

  const expoMessages = [];
  const results = [];
  const webPushTokens = tokens.filter((t) => t.kind === "web_push" && t.subscription?.endpoint);

  // ── 1. Web Push (Chrome/Android/Edge → Mibro Fit → Mibro Lite) ─────────
  if (webPushTokens.length > 0) {
    try {
      await ensureVapid();
      const webPayload = JSON.stringify({
        ...formatted,
        type,
        notificationId: data.notificationId,
      });

      for (const t of webPushTokens) {
        try {
          await webpush.sendNotification(t.subscription, webPayload, {
            TTL: 3600,
            urgency: normalizedPriority === "critical" || normalizedPriority === "high" ? "high" : "normal",
          });
          results.push({ token: t.token, kind: "web_push", status: "ok" });
        } catch (err) {
          results.push({ token: t.token, kind: "web_push", status: "error", error: err.message });
          if (err.statusCode === 404 || err.statusCode === 410) {
            PushToken.deleteOne({ _id: t._id }).catch(() => {});
          }
        }
      }
    } catch (err) {
      results.push({ kind: "web_push", status: "error", error: err.message });
    }
  }

  // ── 2. Expo Mobile Push (Android/iOS app → Mibro Fit → Mibro Lite) ─────
  for (const t of tokens) {
    if (t.kind === "web_push") continue;
    if (!Expo.isExpoPushToken(t.token)) {
      console.log(`\n📲 [MOCK PUSH] to ${t.token}: ${formatted.title} — ${formatted.body}\n`);
      results.push({ token: t.token, kind: "mock", mock: true });
      continue;
    }
    expoMessages.push({
      to: t.token,
      sound: "default",
      channelId: "medtracker-watch",
      title: formatted.title,
      body: formatted.body,
      data: { ...data, type, templateId: formatted.templateId, url: formatted.url },
      priority: normalizedPriority === "high" || normalizedPriority === "critical" ? "high" : "default",
    });
  }

  if (expoMessages.length > 0) {
    const chunks = expo.chunkPushNotifications(expoMessages);
    for (const chunk of chunks) {
      try {
        const tickets = await expo.sendPushNotificationsAsync(chunk);
        tickets.forEach((ticket, i) => {
          results.push({ token: chunk[i].to, kind: "expo", status: ticket.status, error: ticket.details?.error });
          if (ticket.status === "error" && ticket.details?.error === "DeviceNotRegistered") {
            PushToken.deleteOne({ token: chunk[i].to }).catch(() => {});
          }
        });
      } catch (err) {
        results.push({ kind: "expo", error: err.message });
      }
    }
  }

  const sent = results.filter((r) => r.status === "ok" || r.mock).length;
  return { sent, results, formatted };
};

module.exports = { sendPush, getVapidPublicKey };
