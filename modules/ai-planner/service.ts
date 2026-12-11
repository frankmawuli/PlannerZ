import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { calculateBudgetMetrics, fromCents, toCents } from "@/modules/budgets/calculations";
import { validateActivities, validateAllocations } from "@/modules/budgets/validate";
import { plannerInstructions } from "./agent/instructions";
import { getProviderSelection, runProviderAgent, type ToolCallLog } from "./agent/providers";
import { plannerTools } from "./agent/tools";
import { parseGeneratedPlan } from "./parse";
import type { GeneratedPlan } from "./schema";

export type EventSnapshot = {
  name: string;
  eventType: string;
  location: string;
  guestCount: number;
  budget: number;
  currency: string;
  theme: string | null;
  eventDate: string;
  startTime: string | null;
  durationMin: number;
  notes: string | null;
};

export function buildPrompt(e: EventSnapshot): string {
  return [
    `Event: ${e.name} (${e.eventType})`,
    `Location: ${e.location}`,
    `Date: ${e.eventDate}`,
    e.startTime ? `Start time: ${e.startTime}` : "Start time: not specified (assume 12:00)",
    `Duration: ${e.durationMin} minutes`,
    `Guests: ${e.guestCount}`,
    `Budget: ${e.budget} ${e.currency}`,
    `Theme: ${e.theme ?? "none specified"}`,
    `Additional notes: ${e.notes ?? "none"}`,
  ].join("\n");
}

type ItemPricing = { id: string; unitPrice: number };

/** Throws with every problem found, so the job retries (or fails) instead of persisting a bad plan. */
export function checkPlan(plan: GeneratedPlan, e: EventSnapshot, known: Map<string, ItemPricing>): void {
  const problems = [
    ...validateAllocations(plan.allocations, e.budget),
    ...validateActivities(
      plan.activities,
      e.durationMin,
      e.startTime,
    ),
  ];
  for (const item of plan.items) {
    if (!known.has(item.catalogue_item_id)) problems.push(`Unknown catalogue item ${item.catalogue_item_id}`);
  }
  if (problems.length > 0) throw new Error(`Generated plan failed validation: ${problems.join("; ")}`);
}

export function priceItems(plan: GeneratedPlan, known: Map<string, ItemPricing>) {
  const merged = new Map<string, { quantity: number; notes?: string }>();
  for (const item of plan.items) {
    const existing = merged.get(item.catalogue_item_id);
    if (existing) existing.quantity += item.quantity;
    else merged.set(item.catalogue_item_id, { quantity: item.quantity, notes: item.notes });
  }
  let totalCents = 0;
  const lines = [...merged.entries()].map(([id, { quantity, notes }]) => {
    const unitCents = toCents(known.get(id)!.unitPrice);
    const lineCents = unitCents * quantity;
    totalCents += lineCents;
    return { catalogueItemId: id, quantity, notes: notes ?? null, unitPrice: fromCents(unitCents), lineTotal: fromCents(lineCents) };
  });
  return { lines, total: fromCents(totalCents) };
}

export async function processPlanGeneration(runId: string): Promise<void> {
  const run = await prisma.generationRun.findUnique({ where: { id: runId } });
  if (!run) throw new Error(`Generation run ${runId} not found`);
  if (run.status === "completed") return; // idempotent against redelivery

  const selection = getProviderSelection();
  await prisma.generationRun.update({
    where: { id: runId },
    data: { status: "generating", startedAt: new Date(), model: selection.model, errorMessage: null, attempts: { increment: 1 } },
  });

  // Retries reuse the run; clear partial output from an earlier attempt.
  await prisma.plan.deleteMany({ where: { runId } });
  await prisma.agentToolCall.deleteMany({ where: { runId } });

  const snapshot = run.inputSnapshot as unknown as EventSnapshot;
  let sequenceNo = 0;
  const responseText = await runProviderAgent(
    {
      system: plannerInstructions,
      prompt: buildPrompt(snapshot),
      tools: plannerTools,
      onToolCall: async (call: ToolCallLog) => {
        sequenceNo += 1;
        await prisma.agentToolCall.create({
          data: {
            runId,
            sequenceNo,
            toolName: call.name,
            toolInput: call.input as Prisma.InputJsonValue,
            toolOutput: (call.output ?? undefined) as Prisma.InputJsonValue | undefined,
            status: call.status,
            latencyMs: call.latencyMs,
          },
        });
      },
    },
    selection,
  );

  const plan = parseGeneratedPlan(responseText);
  const catalogue = await prisma.catalogueItem.findMany({
    where: { id: { in: plan.items.map((i) => i.catalogue_item_id) }, isActive: true },
  });
  const known = new Map(catalogue.map((c) => [c.id, { id: c.id, unitPrice: Number(c.unitPrice) }]));
  checkPlan(plan, snapshot, known);
  const { lines, total } = priceItems(plan, known);
  const { budgetVariance, withinBudget } = calculateBudgetMetrics(total, snapshot.budget);

  await prisma.$transaction(async (tx) => {
    const max = await tx.plan.aggregate({ where: { eventId: run.eventId }, _max: { version: true } });
    await tx.plan.create({
      data: {
        eventId: run.eventId,
        runId,
        version: (max._max.version ?? 0) + 1,
        summary: plan.summary,
        estimatedTotal: total,
        budgetVariance: budgetVariance ?? 0,
        withinBudget: withinBudget ?? true,
        currency: snapshot.currency,
        activities: {
          create: [...plan.activities]
            .sort((a, b) => a.start.localeCompare(b.start))
            .map((a, index) => ({
              sortOrder: index,
              title: a.title,
              description: a.description,
              startTime: a.start,
              endTime: a.end,
              durationMin: toMinutes(a.end) - toMinutes(a.start),
            })),
        },
        allocations: {
          create: plan.allocations.map((a) => ({ category: a.category, amount: a.amount, rationale: a.rationale, source: "ai_estimate" })),
        },
        items: { create: lines.map((l) => ({ ...l, priceSource: "catalogue" })) },
      },
    });
    await tx.generationRun.update({ where: { id: runId }, data: { status: "completed", finishedAt: new Date() } });
  });
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
