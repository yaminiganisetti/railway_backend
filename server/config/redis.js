const { createClient } = require("redis");

let redisClient = null;
let isRedisReady = false;

function buildRedisUrl() {
  if (process.env.REDIS_URL) {
    return process.env.REDIS_URL;
  }

  const host = process.env.REDIS_HOST || "127.0.0.1";
  const port = process.env.REDIS_PORT || "6379";
  return `redis://${host}:${port}`;
}

async function connectRedis() {
  if (redisClient) {
    return redisClient;
  }

  redisClient = createClient({
    url: buildRedisUrl(),
    socket: {
      reconnectStrategy(retries) {
        if (retries >= 2) {
          return false;
        }
        return 250;
      },
    },
  });

  redisClient.on("error", (error) => {
    isRedisReady = false;
    console.error("Redis error");
    console.error(error.message);
  });

  redisClient.on("ready", () => {
    isRedisReady = true;
    console.log("Redis connected");
  });

  redisClient.on("end", () => {
    isRedisReady = false;
    console.warn("Redis connection closed");
  });

  try {
    await redisClient.connect();
  } catch (error) {
    isRedisReady = false;
    console.warn("Redis connection failed, continuing without cache");
    console.warn(error.message);
  }

  return redisClient;
}

function getRedisClient() {
  return redisClient;
}

function redisAvailable() {
  return Boolean(redisClient && isRedisReady);
}

module.exports = {
  connectRedis,
  getRedisClient,
  redisAvailable,
};
