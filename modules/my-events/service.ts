import { randomInt } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { planInclude } from "@/modules/events/plan-include";
import type { PartyPlan, PlannerConfig } from "@/modules/planner/types";
import type { SavedPlan } from "@/modules/my-events/data";
import { CATALOGUE_BY_ID } from "@/modules/planner/catalogue";
import { TEMPLATE_BY_ID } from "@/modules/planner/templates";

export const confirmSchema = z.object({ chosen: z.enum(["lean", "recommended"]).default("recommended") });

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newReference = () => `PP-${Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/** Checkout: marks the plan as confirmed with a shareable reference. Idempotent. */
export async function confirmPlan(userId: string, planId: string, input: z.infer<typeof confirmSchema>) {
  const plan = await prisma.plan.findUnique({ where: { id: planId }, include: { event: { select: { userId: true } } } });
  if (!plan || plan.event.userId !== userId) throw new HttpError(404, "Plan not found");
  if (plan.reference) return { id: plan.id, reference: plan.reference, checkedOutAt: plan.checkedOutAt, chosen: plan.chosen };
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const updated = await prisma.plan.update({ where: { id: planId }, data: { reference: newReference(), checkedOutAt: new Date(), chosen: input.chosen } });
      return { id: updated.id, reference: updated.reference!, checkedOutAt: updated.checkedOutAt, chosen: updated.chosen };
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  throw new HttpError(500, "Could not allocate a reference");
}

export const listMyEventsSchema = z.object({
  q: z.string().trim().max(100).optional(),
  when: z.enum(["upcoming", "past"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const include = { ...planInclude, event: true, transactions: { where: { status: "paid" }, select: { id: true }, take: 1 } } satisfies Prisma.PlanInclude;
type PlanRow = Prisma.PlanGetPayload<{ include: typeof include }>;

/** Maps a confirmed DB plan to the SavedPlan shape the My Events UI renders. */
export function toSavedPlan(p: PlanRow): SavedPlan {
  const total = Number(p.estimatedTotal);
  const budget = Number(p.event.budget);
  const chosen = p.chosen === "lean" ? "lean" : "recommended";
  const template = TEMPLATE_BY_ID.get(p.event.theme ?? "");
  return {
    id: p.id,
    reference: p.reference ?? "",
    name: p.event.name,
    templateId: p.event.theme ?? "custom",
    color: template?.color ?? "#7B61FF",
    eventType: p.event.eventType,
    date: p.event.eventDate.toISOString().slice(0, 10),
    startTime: p.event.startTime ?? "",
    location: p.event.location,
    guests: p.event.guestCount,
    currency: p.currency,
    checkedOutAt: (p.checkedOutAt ?? p.createdAt).toISOString().slice(0, 10),
    chosen,
    paid: p.transactions.length > 0,
    plan: {
      id: chosen,
      title: chosen === "lean" ? "Lean" : "Recommended",
      tagline: "",
      summary: p.summary,
      items: p.items.map((i) => ({
        id: i.id,
        name: i.catalogueItem.name,
        kind: i.catalogueItem.kind,
        category: i.catalogueItem.category,
        unitPrice: Number(i.unitPrice),
        unitLabel: CATALOGUE_BY_ID.get(i.catalogueItemId)?.unitLabel ?? "each",
        quantity: i.quantity,
        lineTotal: Number(i.lineTotal),
        source: "customer",
        reason: i.notes ?? "",
      })),
      allocations: p.allocations.map((a) => ({ category: a.category, amount: Number(a.amount) })),
      activities: p.activities.map((a) => ({ title: a.title, start: a.startTime, end: a.endTime })),
      total,
      budget,
      variance: Number(p.budgetVariance),
      withinBudget: p.withinBudget,
      percentUsed: budget > 0 ? Math.round((total / budget) * 100) : 0,
      highlights: [],
      omitted: [],
    },
  };
}

export async function listMyEvents(userId: string, input: z.infer<typeof listMyEventsSchema>) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const where: Prisma.PlanWhereInput = {
    reference: { not: null },
    event: {
      userId,
      ...(input.when && { eventDate: input.when === "upcoming" ? { gte: today } : { lt: today } }),
      ...(input.q && { OR: [{ name: { contains: input.q, mode: "insensitive" } }, { location: { contains: input.q, mode: "insensitive" } }, { eventType: { contains: input.q, mode: "insensitive" } }] }),
    },
  };
  const [rows, total] = await Promise.all([
    prisma.plan.findMany({ where, include, orderBy: { checkedOutAt: "desc" }, skip: (input.page - 1) * input.limit, take: input.limit }),
    prisma.plan.count({ where }),
  ]);
  return { events: rows.map(toSavedPlan), total, page: input.page };
}

export async function getMyEvent(userId: string, id: string) {
  const p = await prisma.plan.findUnique({ where: { id }, include });
  if (!p || p.event.userId !== userId || !p.reference) throw new HttpError(404, "Event not found");
  return toSavedPlan(p);
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Persists a planner result as an event + confirmed plan (checkout step of the AI planner wizard). */
export async function saveCheckedOutPlan(userId: string, config: PlannerConfig, party: PartyPlan) {
  const knownIds = new Set((await prisma.catalogueItem.findMany({ select: { id: true } })).map((c) => c.id));
  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = newReference();
    try {
      return await prisma.$transaction(async (tx) => {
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
        const run = await tx.generationRun.create({
          data: { eventId: event.id, sessionId: session.id, userId, status: "completed", idempotencyKey: `planner:${reference}`, inputSnapshot: { source: "planner-wizard", config }, attempts: 1, model: "planner", startedAt: new Date(), finishedAt: new Date() },
        });
        const plan = await tx.plan.create({
          data: {
            eventId: event.id,
            runId: run.id,
            version: 1,
            summary: party.summary,
            estimatedTotal: party.total,
            budgetVariance: party.variance,
            withinBudget: party.withinBudget,
            currency: config.currency,
            reference,
            checkedOutAt: new Date(),
            chosen: party.id,
            allocations: { create: party.allocations.map((a) => ({ category: a.category, amount: a.amount, rationale: "Planner allocation", source: "planner" })) },
            activities: { create: party.activities.map((a, i) => ({ sortOrder: i, title: a.title, description: a.title, startTime: a.start, endTime: a.end, durationMin: Math.max(0, minutes(a.end) - minutes(a.start)) })) },
            items: { create: party.items.filter((l) => knownIds.has(l.id)).map((l) => ({ catalogueItemId: l.id, quantity: l.quantity, unitPrice: l.unitPrice, lineTotal: l.lineTotal, notes: l.reason })) },
          },
        });
        return { planId: plan.id, eventId: event.id, reference };
      });
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  throw new HttpError(500, "Could not allocate a reference");
}
