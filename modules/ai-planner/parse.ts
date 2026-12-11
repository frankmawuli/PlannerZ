import { logger } from "@/lib/logger";
import { generatedPlanSchema, type GeneratedPlan } from "./schema";

// Some models wrap JSON in a markdown fence despite instructions.
export function stripMarkdownFence(response: string): string {
  const match = response.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1] : response;
}

// Last resort: take the outermost {...} span (models sometimes add prose).
export function extractJsonObject(response: string): string | null {
  const start = response.indexOf("{");
  const end = response.lastIndexOf("}");
  return start !== -1 && end > start ? response.slice(start, end + 1) : null;
}

export function parseGeneratedPlan(response: string): GeneratedPlan {
  let value: unknown;
  let parsed = false;
  for (const candidate of [response, stripMarkdownFence(response), extractJsonObject(response)]) {
    if (!candidate) continue;
    try {
      value = JSON.parse(candidate);
      parsed = true;
      break;
    } catch {
      // try the next, more tolerant candidate
    }
  }
  if (!parsed) {
    logger.error({ length: response.length, head: response.slice(0, 300) }, "Unparseable plan response");
    throw new Error("AI provider returned invalid JSON for the event plan");
  }
  return generatedPlanSchema.parse(value);
}
