import IORedis from "ioredis";

const globalForRedis = globalThis as unknown as { redis?: IORedis };

/** BullMQ requires maxRetriesPerRequest: null on its connections. */
export function getRedis(): IORedis {
  globalForRedis.redis ??= new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    maxRetriesPerRequest: null,
    lazyConnect: true,
  });
  return globalForRedis.redis;
}
