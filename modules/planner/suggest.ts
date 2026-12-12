import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getProviderSelection, runProviderAgent } from "@/modules/ai-planner/agent/providers";
import { extractJsonObject, stripMarkdownFence } from "@/modules/ai-planner/parse";
import { plannerTools } from "@/modules/ai-planner/agent/tools";
import { logger } from "@/lib/logger";
import type { PlannerGenerateInput } from "./generate";

export type Suggestion = { id: string; quantity: number; reason: string; kind: "add" | "fix" };

const SYSTEM = `You are Party Wagon's event planning assistant reviewing a customer's item list BEFORE a plan is generated.
Call search_catalogue to see real items. Only suggest catalogue_item_id values returned by that tool.
Find at most 5 improvements: missing essentials the customer marked, and quantities that don't fit the guest count ("fix" with the corrected total quantity). Suggest "add" only for items not already in the list.
Return only raw JSON (no markdown): {"suggestions":[{"catalogue_item_id":"...","quantity":1,"kind":"add","reason":"one short sentence"}]}. Return {"suggestions":[]} if the list is fine.`;

const outputSchema = z.object({
  suggestions: z.array(z.object({ catalogue_item_id: z.string(), quantity: z.number().int().min(1).max(10000), kind: z.enum(["add", "fix"]), reason: z.string().trim().min(1).max(300) })),
});

export async function suggestImprovements(input: Pick<PlannerGenerateInput, "config" | "selected">): Promise<Suggestion[]> {
  const { config, selected } = input;
  const prompt = [
    `Event: ${config.name} (${config.eventType}) in ${config.location}`,
    `Guests: ${config.guests}, duration: ${config.durationMin} minutes, budget: ${config.budget} ${config.currency}`,
    `Service categories wanted: ${config.services.join(", ")}`,
    `Marked essential: ${config.essentials.join(", ") || "none"}`,
    `Current items (catalogue_item_id x quantity): ${selected.map((i) => `${i.id} x${i.quantity}`).join(", ") || "none"}`,
  ].join("\n");

  const text = await runProviderAgent({ system: SYSTEM, prompt, tools: plannerTools, maxToolRounds: 4 }, getProviderSelection());

  let json: unknown = null;
  for (const candidate of [text, stripMarkdownFence(text), extractJsonObject(text)]) {
    if (!candidate) continue;
    try {
      json = JSON.parse(candidate);
      break;
    } catch {
      /* try the next candidate */
    }
  }
  const parsed = outputSchema.safeParse(json);
  if (!parsed.success) {
    logger.warn({ issues: parsed.error.issues.length }, "Suggestion output did not match schema");
    return [];
  }
  const valid = new Set((await prisma.catalogueItem.findMany({ where: { id: { in: parsed.data.suggestions.map((s) => s.catalogue_item_id) }, isActive: true }, select: { id: true } })).map((c) => c.id));
  const have = new Map(selected.map((i) => [i.id, i.quantity]));
  return parsed.data.suggestions
    .filter((s) => valid.has(s.catalogue_item_id))
    .filter((s) => (s.kind === "add" ? !have.has(s.catalogue_item_id) : have.has(s.catalogue_item_id) && have.get(s.catalogue_item_id) !== s.quantity))
    .slice(0, 5)
    .map((s) => ({ id: s.catalogue_item_id, quantity: s.quantity, kind: s.kind, reason: s.reason }));
}
