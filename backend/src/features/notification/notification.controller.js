/**
 * NOTIFICATION CONTROLLER — notification.controller.js
 * =======================================================
 * Request handlers for notification routes, alert customisation and
 * push-token registration.
 */

const notificationService = require("./notification.service");

const handle = (res, next, error) => {
  if (error.status) return res.status(error.status).json({ success: false, message: error.message });
  next(error);
};

// GET /api/notifications
exports.getNotifications = async (req, res, next) => {
  try {
    const result = await notificationService.getNotifications(req.user._id, req.query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// GET /api/notifications/unread-count
exports.getUnreadCount = async (req, res, next) => {
  try {
    const result = await notificationService.getUnreadCount(req.user._id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/notifications/:id/read
exports.markAsRead = async (req, res, next) => {
  try {
    const notification = await notificationService.markAsRead(req.params.id, req.user._id);
    res.status(200).json({ success: true, message: "Notification marked as read", data: notification });
  } catch (error) {
    handle(res, next, error);
  }
};

// PATCH /api/notifications/read-all
exports.markAllAsRead = async (req, res, next) => {
  try {
    const result = await notificationService.markAllAsRead(req.user._id);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/notifications/:id
exports.deleteNotification = async (req, res, next) => {
  try {
    const result = await notificationService.deleteNotification(req.params.id, req.user._id);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    handle(res, next, error);
  }
};

// GET /api/notifications/history
exports.getHistory = async (req, res, next) => {
  try {
    const result = await notificationService.getHistory(req.user._id, req.query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// GET /api/notifications/settings
exports.getSettings = async (req, res, next) => {
  try {
    const settings = await notificationService.getSettings(req.user._id);
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// PUT /api/notifications/settings
exports.updateSettings = async (req, res, next) => {
  try {
    const settings = await notificationService.updateSettings(req.user._id, req.body || {});
    res.status(200).json({ success: true, message: "Notification settings saved.", data: settings });
  } catch (error) {
    next(error);
  }
};

// POST /api/notifications/push-token
exports.registerPushToken = async (req, res, next) => {
  try {
    const token = await notificationService.registerPushToken(req.user._id, req.body || {});
    res.status(200).json({ success: true, message: "Device registered for push notifications.", data: token });
  } catch (error) {
    handle(res, next, error);
  }
};

// DELETE /api/notifications/push-token
exports.removePushToken = async (req, res, next) => {
  try {
    const result = await notificationService.removePushToken(req.user._id, req.body?.token || req.query.token);
    res.status(200).json({ success: true, message: "Device unregistered.", data: result });
  } catch (error) {
    next(error);
  }
};

// GET /api/notifications/push-tokens
exports.listPushTokens = async (req, res, next) => {
  try {
    const tokens = await notificationService.listPushTokens(req.user._id);
    res.status(200).json({ success: true, data: tokens });
  } catch (error) {
    next(error);
  }
};

// GET /api/notifications/web-push/public-key
exports.getWebPushPublicKey = async (req, res, next) => {
  try {
    const publicKey = await notificationService.getVapidPublicKey();
    res.status(200).json({ success: true, data: { publicKey } });
  } catch (error) {
    next(error);
  }
};

// POST /api/notifications/web-push/subscribe
exports.subscribeWebPush = async (req, res, next) => {
  try {
    const doc = await notificationService.registerWebPushSubscription(req.user._id, req.body || {});
    res.status(200).json({ success: true, message: "Browser & watch push enabled!", data: { _id: doc._id, platform: doc.platform, kind: doc.kind, deviceName: doc.deviceName, lastSeenAt: doc.lastSeenAt } });
  } catch (error) {
    handle(res, next, error);
  }
};

// DELETE /api/notifications/web-push/unsubscribe
exports.unsubscribeWebPush = async (req, res, next) => {
  try {
    const result = await notificationService.removeWebPushSubscription(req.user._id, req.body?.endpoint || req.query.endpoint);
    res.status(200).json({ success: true, message: "Web push unsubscribed.", data: result });
  } catch (error) {
    next(error);
  }
};

// GET /api/notifications/templates?sample=reminder
exports.getTemplates = async (req, res, next) => {
  try {
    const templates = notificationService.getTemplatesWithPreviews(req.query.sample || "reminder");
    res.status(200).json({ success: true, data: templates });
  } catch (error) {
    next(error);
  }
};

// POST /api/notifications/test — send myself a test alert on every channel using chosen template
exports.sendTest = async (req, res, next) => {
  try {
    const { SAMPLE_EVENTS, formatForPush } = require("./notificationTemplates");
    const type = req.body?.type || "reminder";
    const sample = SAMPLE_EVENTS[type] || SAMPLE_EVENTS.reminder;
    const settings = await notificationService.getSettings(req.user._id);
    const templateId = req.body?.templateId || settings.pushTemplate || "watch_compact";
    const priority = ["low", "normal", "high", "critical"].includes(req.body?.priority) ? req.body.priority : sample.priority;
    const title = req.body?.title || sample.title;
    const message = req.body?.message || sample.message;
    const metadata = req.body?.metadata || sample.metadata || {};

    // Temporarily override template if requested for this test
    if (req.body?.templateId && req.body.templateId !== settings.pushTemplate) {
      await notificationService.updateSettings(req.user._id, { pushTemplate: req.body.templateId });
    }

    const notification = await notificationService.createNotification({
      userId: req.user._id,
      type,
      title,
      message,
      priority,
      channel: "all",
      metadata,
      io: req.app.locals.io,
    });

    const formatted = formatForPush({
      templateId,
      type,
      title,
      message,
      priority,
      watchMode: settings.watchMode !== false,
      vibrationEnabled: settings.vibrationEnabled !== false,
      metadata,
    });

    res.status(200).json({ success: true, message: "Test notification sent!", data: { notification, formatted } });
  } catch (error) {
    next(error);
  }
};
