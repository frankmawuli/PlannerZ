import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  generationRun: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  event: { findUnique: vi.fn() },
  planningSession: { findFirst: vi.fn(), create: vi.fn() },
  $transaction: vi.fn(),
}));
const enqueue = vi.hoisted(() => vi.fn());
const limit = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/services/generation/queue", () => ({ enqueueGeneration: enqueue }));
vi.mock("@/lib/rate-limit", () => ({ enforceGenerationLimit: limit }));

import { createEventAndRun, regenerate } from "@/modules/events/service";

const input = {
  name: "Party", eventType: "birthday", location: "Accra", guestCount: 20, budget: 1000,
  currency: "GHS", eventDate: "2027-01-01", durationMin: 120,
};

beforeEach(() => vi.clearAllMocks());

describe("createEventAndRun", () => {
  it("returns the existing run for a duplicate submission without enqueueing or rate limiting", async () => {
    db.generationRun.findUnique.mockResolvedValue({ id: "run1", eventId: "ev1" });
    const result = await createEventAndRun("u1", input);
    expect(result).toEqual({ runId: "run1", eventId: "ev1", duplicate: true });
    expect(enqueue).not.toHaveBeenCalled();
    expect(limit).not.toHaveBeenCalled();
  });

  it("creates and enqueues a new run", async () => {
    db.generationRun.findUnique.mockResolvedValue(null);
    db.$transaction.mockResolvedValue({ event: { id: "ev2" }, run: { id: "run2" } });
    const result = await createEventAndRun("u1", input);
    expect(result).toEqual({ runId: "run2", eventId: "ev2", duplicate: false });
    expect(limit).toHaveBeenCalledWith("u1");
    expect(enqueue).toHaveBeenCalledWith("run2");
  });

  it("marks the run failed and returns 503 when enqueueing fails", async () => {
    db.generationRun.findUnique.mockResolvedValue(null);
    db.$transaction.mockResolvedValue({ event: { id: "ev3" }, run: { id: "run3" } });
    enqueue.mockRejectedValueOnce(new Error("redis down"));
    await expect(createEventAndRun("u1", input)).rejects.toMatchObject({ status: 503 });
    expect(db.generationRun.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "failed" }) }));
  });
});

describe("regenerate", () => {
  it("404s for another user's event", async () => {
    db.event.findUnique.mockResolvedValue({ id: "ev", userId: "someone-else" });
    await expect(regenerate("u1", "ev")).rejects.toMatchObject({ status: 404 });
  });

  it("returns the in-flight run instead of starting another", async () => {
    db.event.findUnique.mockResolvedValue({ id: "ev", userId: "u1" });
    db.generationRun.findFirst.mockResolvedValue({ id: "inflight", status: "generating" });
    expect(await regenerate("u1", "ev")).toEqual({ runId: "inflight", eventId: "ev", duplicate: true });
    expect(enqueue).not.toHaveBeenCalled();
  });
});
