import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() } }));

import { parseGeneratedPlan } from "@/modules/ai-planner/parse";

const plan = {
  summary: "A fun party",
  allocations: [{ category: "venue_setup", amount: 100, rationale: "Hall" }],
  activities: [{ title: "Start", description: "Begin", start: "14:00", end: "15:00" }],
  items: [{ catalogue_item_id: "abc", quantity: 2 }],
};
const json = JSON.stringify(plan);

describe("parseGeneratedPlan", () => {
  it("parses raw JSON", () => expect(parseGeneratedPlan(json).summary).toBe("A fun party"));
  it("parses fenced JSON", () => expect(parseGeneratedPlan("```json\n" + json + "\n```").items).toHaveLength(1));
  it("parses JSON wrapped in prose", () => expect(parseGeneratedPlan(`Here you go: ${json} Enjoy!`).activities).toHaveLength(1));
  it("throws on malformed JSON", () => expect(() => parseGeneratedPlan("not json")).toThrow(/invalid JSON/));
  it("throws on schema violations", () => {
    expect(() => parseGeneratedPlan(JSON.stringify({ ...plan, activities: [] }))).toThrow();
    expect(() => parseGeneratedPlan(JSON.stringify({ ...plan, activities: [{ ...plan.activities[0], start: "2pm" }] }))).toThrow();
  });
});
