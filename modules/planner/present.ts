import type { Prisma } from "@/generated/prisma/client";
import { planInclude } from "@/modules/events/plan-include";
import type { EventSnapshot, PlanVariant } from "@/modules/ai-planner/service";
import { CATALOGUE_BY_ID } from "./catalogue";
import { CATEGORIES, type PartyPlan, type ToolCall } from "./types";

export const runInclude = {
  plan: { include: planInclude },
  toolCalls: { orderBy: { sequenceNo: "asc" } },
} satisfies Prisma.GenerationRunInclude;
export type RunRow = Prisma.GenerationRunGetPayload<{ include: typeof runInclude }>;

const COPY: Record<PlanVariant, { title: string; tagline: string }> = {
  lean: { title: "Lean", tagline: "Just the essentials, budget protected" },
  recommended: { title: "Recommended", tagline: "The fuller party guests remember" },
};

const money = (n: number, currency: string) => new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

/** Maps a real generated plan (database) to the shape the planner wizard renders. */
export function presentPlan(run: RunRow): PartyPlan | null {
  const p = run.plan;
  if (!p) return null;
  const snap = run.inputSnapshot as unknown as EventSnapshot;
  const variant: PlanVariant = snap.variant ?? "recommended";
  const mine = new Set((snap.selectedItems ?? []).map((i) => i.id));
  const total = Number(p.estimatedTotal);
  const budget = snap.budget;
  const variance = Number(p.budgetVariance);

  const items = p.items.map((i) => ({
    id: i.catalogueItemId,
    name: i.catalogueItem.name,
    kind: i.catalogueItem.kind,
    category: i.catalogueItem.category,
    unitPrice: Number(i.unitPrice),
    unitLabel: CATALOGUE_BY_ID.get(i.catalogueItemId)?.unitLabel ?? "each",
    quantity: i.quantity,
    lineTotal: Number(i.lineTotal),
    source: mine.has(i.catalogueItemId) ? ("customer" as const) : ("agent" as const),
    reason: i.notes ?? "",
  }));
  const agentAdds = items.filter((l) => l.source === "agent").length;
  const allocations = CATEGORIES.map((category) => ({ category, amount: Number(p.allocations.find((a) => a.category === category)?.amount ?? 0) }));

  return {
    id: variant,
    ...COPY[variant],
    summary: p.summary,
    items,
    allocations,
    activities: p.activities.map((a) => ({ title: a.title, start: a.startTime, end: a.endTime })),
    total,
    budget,
    variance,
    withinBudget: p.withinBudget,
    percentUsed: budget > 0 ? (total / budget) * 100 : 0,
    highlights: [
      agentAdds > 0 ? `${agentAdds} suggested by the agent on top of your picks` : "Built around exactly what you picked",
      p.withinBudget ? `${money(-variance, snap.currency)} under your budget` : `${money(variance, snap.currency)} over your budget`,
      `${p.activities.length} activities scheduled`,
    ],
    omitted: [],
    planId: p.id,
  };
}

const short = (v: unknown) => {
  const s = typeof v === "string" ? v : JSON.stringify(v ?? {});
  return s.length > 80 ? `${s.slice(0, 77)}…` : s;
};

export function presentToolCalls(run: RunRow): ToolCall[] {
  return run.toolCalls.map((c) => {
    const out = c.toolOutput as { items?: unknown[]; error?: string } | null;
    return {
      tool: c.toolName,
      input: short(c.toolInput),
      result: c.status === "error" ? `error: ${out?.error ?? "failed"}` : Array.isArray(out?.items) ? `${out.items.length} items` : "ok",
    };
  });
}

export function presentRun(run: RunRow) {
  const snap = run.inputSnapshot as unknown as EventSnapshot;
  return {
    id: run.id,
    variant: (snap.variant ?? "recommended") as PlanVariant,
    status: run.status,
    errorMessage: run.status === "failed" ? friendlyError(run.errorMessage) : null,
    trace: presentToolCalls(run),
    plan: run.status === "completed" ? presentPlan(run) : null,
  };
}

function friendlyError(message: string | null) {
  if (!message) return "The planning agent could not finish this plan.";
  if (/API_KEY|is required when AI_PROVIDER/i.test(message)) return "The AI provider isn't configured yet (missing API key).";
  if (/quota|rate.?limit|429|resource.?exhausted/i.test(message)) return "The AI provider is rate-limited or out of quota right now. Please try again in a minute."
  if (/enqueue/i.test(message)) return "The planning service is unavailable. Please try again shortly.";
  return "The planning agent could not produce a valid plan. Please try again.";
}
