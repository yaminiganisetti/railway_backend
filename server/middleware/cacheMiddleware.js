const { getCache, setCache } = require("../services/cacheService");

function cacheMiddleware(buildKey, ttl) {
  return async function cacheHandler(req, res, next) {
    const key = typeof buildKey === "function" ? buildKey(req) : buildKey;

    const cached = await getCache(key);
    if (cached !== null) {
      return res.json(cached);
    }

    const originalJson = res.json.bind(res);
    res.json = async (body) => {
      await setCache(key, body, ttl);
      return originalJson(body);
    };

    return next();
  };
}

module.exports = cacheMiddleware;
