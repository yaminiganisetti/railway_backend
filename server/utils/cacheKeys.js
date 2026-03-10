function normalizePart(value, fallback = "all") {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  return String(value)
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9:_-]/g, "")
    .toLowerCase();
}

function notificationsListKey(filters = {}) {
  const entries = Object.entries(filters).sort(([a], [b]) => a.localeCompare(b));

  if (entries.length === 0) {
    return "notifications:list:all";
  }

  const suffix = entries
    .map(([key, value]) => `${normalizePart(key)}=${normalizePart(value)}`)
    .join(":");

  return `notifications:list:${suffix}`;
}

function notificationByIdKey(id) {
  return `notifications:item:${normalizePart(id, "unknown")}`;
}

function questionListKey(query = {}) {
  const entries = Object.entries(query).sort(([a], [b]) => a.localeCompare(b));

  if (entries.length === 0) {
    return "questions:list:all";
  }

  const suffix = entries
    .map(([key, value]) => `${normalizePart(key)}=${normalizePart(value)}`)
    .join(":");

  return `questions:list:${suffix}`;
}

function otpKey(identifier) {
  return `otp:${normalizePart(identifier, "unknown")}`;
}

function sessionKey(userId) {
  return `session:${normalizePart(userId, "unknown")}`;
}

module.exports = {
  notificationsListKey,
  notificationByIdKey,
  questionListKey,
  otpKey,
  sessionKey,
};
