const cacheTTL = require("../utils/cacheTTL");
const cacheKeys = require("../utils/cacheKeys");
const {
  getOrSetCache,
  setCache,
  deleteCache,
  deleteByPattern,
} = require("../services/cacheService");
const { sendExamAlertEmail } = require("../services/emailService");
const { sendExamAlertSMS } = require("../services/smsservice");

let Notification;
try {
  Notification = require("../models/notification");
} catch (_error) {
  Notification = null;
}

function ensureNotificationModel() {
  if (!Notification) {
    const error = new Error("Notification model is not available in this server app");
    error.statusCode = 501;
    throw error;
  }
}

async function getNotifications(req, res) {
  ensureNotificationModel();

  const filters = { ...req.query };
  const key = cacheKeys.notificationsListKey(filters);
  const result = await getOrSetCache(key, cacheTTL.NOTIFICATIONS_LIST, async () => {
    return Notification.find(filters).sort({ createdAt: -1 }).lean();
  });

  return res.json({ source: result.fromCache ? "cache" : "db", data: result.data });
}

async function getNotificationById(req, res) {
  ensureNotificationModel();

  const key = cacheKeys.notificationByIdKey(req.params.id);
  const result = await getOrSetCache(key, cacheTTL.NOTIFICATION_ITEM, async () => {
    return Notification.findById(req.params.id).lean();
  });

  if (!result.data) {
    return res.status(404).json({ message: "Notification not found" });
  }

  return res.json({ source: result.fromCache ? "cache" : "db", data: result.data });
}

async function createNotification(req, res) {
  ensureNotificationModel();
  const notification = await Notification.create(req.body);
  await deleteByPattern("notifications:list:*");
  await setCache(
    cacheKeys.notificationByIdKey(notification._id),
    notification.toObject(),
    cacheTTL.NOTIFICATION_ITEM
  );

  const recipientEmails = Array.isArray(req.body.recipientEmails) ? req.body.recipientEmails : [];
  const recipientPhones = Array.isArray(req.body.recipientPhones) ? req.body.recipientPhones : [];

  const notificationData = {
    examName: notification.title || req.body.examName,
    applyStart: notification.applyStart,
    applyEnd: notification.applyEnd,
    vacancyCount: notification.vacancyCount,
    officialLink: notification.officialLink,
  };

  const emailResults = await Promise.all(
    recipientEmails.map((email) => sendExamAlertEmail(email, notificationData))
  );
  const smsResults = await Promise.all(
    recipientPhones.map((phone) => sendExamAlertSMS(phone, notificationData))
  );

  return res.status(201).json({
    data: notification,
    alerts: {
      emailSent: emailResults.filter((item) => item && item.success).length,
      smsSent: smsResults.filter((item) => item && item.success).length,
    },
  });
}

async function updateNotification(req, res) {
  ensureNotificationModel();
  const notification = await Notification.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }

  await deleteByPattern("notifications:list:*");
  await setCache(
    cacheKeys.notificationByIdKey(notification._id),
    notification.toObject(),
    cacheTTL.NOTIFICATION_ITEM
  );

  return res.json({ data: notification });
}

async function deleteNotification(req, res) {
  ensureNotificationModel();
  const notification = await Notification.findByIdAndDelete(req.params.id);

  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }

  await deleteByPattern("notifications:list:*");
  await deleteCache(cacheKeys.notificationByIdKey(req.params.id));

  return res.json({ message: "Notification deleted" });
}

module.exports = {
  getNotifications,
  getNotificationById,
  createNotification,
  updateNotification,
  deleteNotification,
};
