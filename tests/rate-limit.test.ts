import { beforeEach, describe, expect, it, vi } from "vitest";

const redis = vi.hoisted(() => ({ incr: vi.fn(), expire: vi.fn() }));
vi.mock("@/lib/redis", () => ({ getRedis: () => redis }));

import { enforceGenerationLimit } from "@/lib/rate-limit";

beforeEach(() => {
  vi.clearAllMocks();
  process.env.DATABASE_URL = "postgresql://x";
});

describe("enforceGenerationLimit", () => {
  it("sets the window on the first request", async () => {
    redis.incr.mockResolvedValue(1);
    await enforceGenerationLimit("u1");
    expect(redis.expire).toHaveBeenCalledWith("ratelimit:generation:u1", 3600);
  });
  it("allows up to the limit and rejects beyond it with 429", async () => {
    redis.incr.mockResolvedValue(5);
    await expect(enforceGenerationLimit("u1")).resolves.toBeUndefined();
    redis.incr.mockResolvedValue(6);
    await expect(enforceGenerationLimit("u1")).rejects.toMatchObject({ status: 429 });
  });
});
