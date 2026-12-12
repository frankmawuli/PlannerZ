import { getEnv } from "./env";
import { HttpError } from "./http";
import { getRedis } from "./redis";

/** Fixed-window counter per user; throws 429 when the limit is exceeded. */
export async function enforceGenerationLimit(userId: string): Promise<void> {
  const { GENERATION_RATE_LIMIT, GENERATION_RATE_WINDOW_SECONDS } = getEnv();
  const redis = getRedis();
  const key = `ratelimit:generation:${userId}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, GENERATION_RATE_WINDOW_SECONDS);
  if (count > GENERATION_RATE_LIMIT) throw new HttpError(429, "Generation limit reached. Try again later.");
}

const AUTH_LIMIT = 10;
const AUTH_WINDOW_SECONDS = 15 * 60;

/** Throttles login/signup attempts per key (email + IP). Fails open if Redis is unreachable. */
export async function enforceAuthLimit(key: string): Promise<void> {
  let count: number | null = null;
  try {
    const redis = getRedis();
    const k = `ratelimit:auth:${key}`;
    count = await Promise.race([
      redis.incr(k).then(async (c) => {
        if (c === 1) await redis.expire(k, AUTH_WINDOW_SECONDS);
        return c;
      }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 800)),
    ]);
  } catch {
    count = null;
  }
  if (count !== null && count > AUTH_LIMIT) {
    throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.");
  }
}

const SUGGEST_LIMIT = 30;
const SUGGEST_WINDOW_SECONDS = 60 * 60;

/** Caps the planner's "suggest improvements" model calls per user. */
export async function enforceSuggestionLimit(userId: string): Promise<void> {
  const redis = getRedis();
  const key = `ratelimit:suggest:${userId}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, SUGGEST_WINDOW_SECONDS);
  if (count > SUGGEST_LIMIT) throw new HttpError(429, "Too many suggestion requests. Try again later.");
}
