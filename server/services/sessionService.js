const cacheTTL = require("../utils/cacheTTL");
const cacheKeys = require("../utils/cacheKeys");
const { getCache, setCache, deleteCache } = require("./cacheService");

async function storeOTP(identifier, otp, ttl = cacheTTL.OTP) {
  return setCache(cacheKeys.otpKey(identifier), { otp }, ttl);
}

async function verifyOTP(identifier, otp) {
  const stored = await getCache(cacheKeys.otpKey(identifier));
  if (!stored || stored.otp !== otp) {
    return false;
  }

  await deleteOTP(identifier);
  return true;
}

async function deleteOTP(identifier) {
  return deleteCache(cacheKeys.otpKey(identifier));
}

async function storeSession(key, data, ttl = cacheTTL.SESSION) {
  return setCache(cacheKeys.sessionKey(key), data, ttl);
}

async function getSession(key) {
  return getCache(cacheKeys.sessionKey(key));
}

async function deleteSession(key) {
  return deleteCache(cacheKeys.sessionKey(key));
}

module.exports = {
  storeOTP,
  verifyOTP,
  deleteOTP,
  storeSession,
  getSession,
  deleteSession,
};
