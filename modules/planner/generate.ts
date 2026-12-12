import { createHash } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { enforceGenerationLimit } from "@/lib/rate-limit";
import type { EventSnapshot, PlanVariant } from "@/modules/ai-planner/service";
import { enqueueGeneration } from "@/services/generation/queue";
import { CATEGORIES } from "./types";

const ESSENTIAL_KEYS = ["food", "drinks", "cake", "seating", "cleanup", "security", "transport"] as const;
export const VARIANTS: PlanVariant[] = ["lean", "recommended"];

export const plannerGenerateSchema = z.object({
  /** Client-generated per click: makes a double submit idempotent while a retry still starts fresh. */
  requestId: z.string().min(8).max(64),
  /** The draft from the previous attempt; deleted so abandoned drafts don't pile up. */
  replaceEventId: z.string().min(1).optional(),
  config: z.object({
    templateId: z.string().max(50),
    name: z.string().trim().min(1).max(255),
    eventType: z.string().trim().min(1).max(100),
    date: z.string().date(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    durationMin: z.number().int().min(60).max(7 * 24 * 60),
    guests: z.number().int().min(1).max(100000),
    budget: z.number().positive().max(1_000_000_000),
    currency: z.string().length(3),
    location: z.string().trim().min(1).max(255),
    services: z.array(z.enum(CATEGORIES)).min(1),
    essentials: z.array(z.enum(ESSENTIAL_KEYS)),
    notes: z.string().max(4000),
  }),
  selected: z.array(z.object({ id: z.string().min(1), quantity: z.number().int().min(1).max(10000) })).max(100),
});
export type PlannerGenerateInput = z.infer<typeof plannerGenerateSchema>;

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

/** Creates one event and two generation runs (lean + recommended), then queues both. */
export async function startPlannerGeneration(userId: string, input: PlannerGenerateInput) {
  const { config } = input;
  const keyFor = (v: PlanVariant) => sha(`planner:${userId}:${input.requestId}:${v}`);

  const existing = await prisma.generationRun.findUnique({ where: { idempotencyKey: keyFor("lean") } });
  if (existing) return { eventId: existing.eventId, duplicate: true };

  await enforceGenerationLimit(userId);

  if (input.replaceEventId) {
    // Only an unconfirmed draft the user owns may be replaced.
    await prisma.event.deleteMany({ where: { id: input.replaceEventId, userId, plans: { none: { reference: { not: null } } } } });
  }

  const snapshotFor = (variant: PlanVariant): EventSnapshot => ({
    name: config.name,
    eventType: config.eventType,
    location: config.location,
    guestCount: config.guests,
    budget: config.budget,
    currency: config.currency,
    theme: config.templateId,
    eventDate: config.date,
    startTime: config.startTime,
    durationMin: config.durationMin,
    notes: config.notes || null,
    variant,
    services: config.services,
    essentials: config.essentials,
    selectedItems: input.selected,
  });

  try {
    const { event, runs } = await prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          userId,
          name: config.name,
          eventType: config.eventType,
          location: config.location,
          guestCount: config.guests,
          budget: config.budget,
          currency: config.currency,
          theme: config.templateId,
          eventDate: new Date(`${config.date}T00:00:00.000Z`),
          startTime: config.startTime,
          durationMin: config.durationMin,
          notes: config.notes || null,
        },
      });
      const session = await tx.planningSession.create({ data: { eventId: event.id } });
      const runs = [];
      for (const variant of VARIANTS) {
        runs.push(
          await tx.generationRun.create({
            data: { eventId: event.id, sessionId: session.id, userId, idempotencyKey: keyFor(variant), inputSnapshot: snapshotFor(variant) as unknown as Prisma.InputJsonValue },
          }),
        );
      }
      return { event, runs };
    });
    try {
      await Promise.all(runs.map((r) => enqueueGeneration(r.id)));
    } catch {
      await prisma.generationRun.updateMany({ where: { eventId: event.id }, data: { status: "failed", errorMessage: "Could not enqueue job" } });
      throw new HttpError(503, "Planning service unavailable. Is the worker running?");
    }
    return { eventId: event.id, duplicate: false };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const raced = await prisma.generationRun.findUnique({ where: { idempotencyKey: keyFor("lean") } });
      if (raced) return { eventId: raced.eventId, duplicate: true };
    }
    throw error;
  }
}
