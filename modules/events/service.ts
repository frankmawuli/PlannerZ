import { createHash } from "node:crypto";
import { Prisma, type Event } from "@/generated/prisma/client";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { enforceGenerationLimit } from "@/lib/rate-limit";
import type { EventSnapshot } from "@/modules/ai-planner/service";
import { enqueueGeneration } from "@/services/generation/queue";
import type { CreateEventInput } from "./schema";

export function snapshotOf(event: Event): EventSnapshot {
  return {
    name: event.name,
    eventType: event.eventType,
    location: event.location,
    guestCount: event.guestCount,
    budget: Number(event.budget),
    currency: event.currency,
    theme: event.theme,
    eventDate: event.eventDate.toISOString().slice(0, 10),
    startTime: event.startTime,
    durationMin: event.durationMin,
    notes: event.notes,
  };
}

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

async function enqueueOrFail(runId: string) {
  try {
    await enqueueGeneration(runId);
  } catch {
    await prisma.generationRun.update({ where: { id: runId }, data: { status: "failed", errorMessage: "Could not enqueue job" } });
    throw new HttpError(503, "Generation service unavailable");
  }
}

/** Creates the event, session and run. Identical submissions within 10 minutes return the existing run. */
export async function createEventAndRun(userId: string, input: CreateEventInput) {
  const bucket = Math.floor(Date.now() / (10 * 60 * 1000));
  const idempotencyKey = sha(`create:${userId}:${bucket}:${JSON.stringify(input)}`);

  const existing = await prisma.generationRun.findUnique({ where: { idempotencyKey } });
  if (existing) return { runId: existing.id, eventId: existing.eventId, duplicate: true };

  await enforceGenerationLimit(userId);

  try {
    const { event, run } = await prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          userId,
          name: input.name,
          eventType: input.eventType,
          location: input.location,
          guestCount: input.guestCount,
          budget: input.budget,
          currency: input.currency,
          theme: input.theme ?? null,
          eventDate: new Date(input.eventDate),
          startTime: input.startTime ?? null,
          durationMin: input.durationMin,
          notes: input.notes ?? null,
        },
      });
      const session = await tx.planningSession.create({ data: { eventId: event.id } });
      const run = await tx.generationRun.create({
        data: { eventId: event.id, sessionId: session.id, userId, idempotencyKey, inputSnapshot: snapshotOf(event) as unknown as Prisma.InputJsonValue },
      });
      return { event, run };
    });
    await enqueueOrFail(run.id);
    return { runId: run.id, eventId: event.id, duplicate: false };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const raced = await prisma.generationRun.findUnique({ where: { idempotencyKey } });
      if (raced) return { runId: raced.id, eventId: raced.eventId, duplicate: true };
    }
    throw error;
  }
}

/** Queues a fresh run from the event's current requirements. Returns the in-flight run on double-submit. */
export async function regenerate(userId: string, eventId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.userId !== userId) throw new HttpError(404, "Event not found");

  const latest = await prisma.generationRun.findFirst({ where: { eventId }, orderBy: { createdAt: "desc" } });
  if (latest && (latest.status === "queued" || latest.status === "generating")) {
    return { runId: latest.id, eventId, duplicate: true };
  }

  await enforceGenerationLimit(userId);
  const session = await prisma.planningSession.findFirst({ where: { eventId }, orderBy: { createdAt: "desc" } });
  const idempotencyKey = `regen:${eventId}:${latest?.id ?? "first"}`;

  try {
    const run = await prisma.generationRun.create({
      data: {
        eventId,
        sessionId: session?.id ?? (await prisma.planningSession.create({ data: { eventId } })).id,
        userId,
        idempotencyKey,
        inputSnapshot: snapshotOf(event) as unknown as Prisma.InputJsonValue,
      },
    });
    await enqueueOrFail(run.id);
    return { runId: run.id, eventId, duplicate: false };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const raced = await prisma.generationRun.findUnique({ where: { idempotencyKey } });
      if (raced) return { runId: raced.id, eventId, duplicate: true };
    }
    throw error;
  }
}
