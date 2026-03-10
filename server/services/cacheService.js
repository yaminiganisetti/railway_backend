const { getRedisClient, redisAvailable } = require("../config/redis");

async function getCache(key) {
  if (!redisAvailable()) {
    return null;
  }

  try {
    const raw = await getRedisClient().get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.warn(`Cache read failed for key: ${key}`);
    console.warn(error.message);
    return null;
  }
}

async function setCache(key, value, ttl) {
  if (!redisAvailable()) {
    return false;
  }

  try {
    await getRedisClient().set(key, JSON.stringify(value), { EX: ttl });
    return true;
  } catch (error) {
    console.warn(`Cache write failed for key: ${key}`);
    console.warn(error.message);
    return false;
  }
}

async function deleteCache(key) {
  if (!redisAvailable()) {
    return 0;
  }

  try {
    return await getRedisClient().del(key);
  } catch (error) {
    console.warn(`Cache delete failed for key: ${key}`);
    console.warn(error.message);
    return 0;
  }
}

async function deleteByPattern(pattern) {
  if (!redisAvailable()) {
    return 0;
  }

  const client = getRedisClient();
  let cursor = 0;
  let deleted = 0;

  try {
    do {
      const reply = await client.scan(cursor, {
        MATCH: pattern,
        COUNT: 100,
      });

      cursor = Number(reply.cursor);
      const keys = reply.keys || [];

      if (keys.length > 0) {
        deleted += await client.del(keys);
      }
    } while (cursor !== 0);
  } catch (error) {
    console.warn(`Cache pattern delete failed for pattern: ${pattern}`);
    console.warn(error.message);
  }

  return deleted;
}

async function getOrSetCache(key, ttl, fetchFn) {
  const cached = await getCache(key);
  if (cached !== null) {
    return { data: cached, fromCache: true };
  }

  const data = await fetchFn();
  await setCache(key, data, ttl);
  return { data, fromCache: false };
}

module.exports = {
  getCache,
  setCache,
  deleteCache,
  deleteByPattern,
  getOrSetCache,
};
