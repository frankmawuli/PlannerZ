import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() } }));

import { buildPrompt, checkPlan, mergeCustomerItems, priceItems, type EventSnapshot } from "@/modules/ai-planner/service";
import { REQUIRED_CATEGORIES } from "@/modules/budgets/validate";
import type { GeneratedPlan } from "@/modules/ai-planner/schema";

const event: EventSnapshot = {
  name: "Ama's 30th", eventType: "birthday", location: "Accra", guestCount: 50, budget: 6000,
  currency: "GHS", theme: "Gold", eventDate: "2027-03-01", startTime: "14:00", durationMin: 240, notes: null,
};
const known = new Map([["a", { id: "a", unitPrice: 12.5 }], ["b", { id: "b", unitPrice: 100 }]]);
const basePlan = (): GeneratedPlan => ({
  summary: "s",
  allocations: REQUIRED_CATEGORIES.map((category) => ({ category, amount: 900, rationale: "r" })),
  activities: [{ title: "Party", description: "d", start: "14:00", end: "18:00" }],
  items: [{ catalogue_item_id: "a", quantity: 3 }],
});

describe("buildPrompt", () => {
  it("includes the key requirements", () => {
    const prompt = buildPrompt(event);
    expect(prompt).toContain("Guests: 50");
    expect(prompt).toContain("Budget: 6000 GHS");
    expect(prompt).toContain("Theme: Gold");
  });
});

describe("buildPrompt for the planner wizard", () => {
  it("includes the variant brief and the customer's picked items", () => {
    const prompt = buildPrompt({ ...event, variant: "lean", services: ["food_beverage"], essentials: ["cake"], selectedItems: [{ id: "catering", quantity: 50 }] });
    expect(prompt).toContain("catering x50");
    expect(prompt).toContain("Plan style: LEAN");
    expect(prompt).toContain("Marked essential by the customer: cake");
    expect(buildPrompt({ ...event, variant: "recommended" })).toContain("Plan style: RECOMMENDED");
  });
});

describe("mergeCustomerItems", () => {
  const valid = new Set(["a", "b"]);
  it("re-adds dropped picks and never lowers a quantity", () => {
    const plan = basePlan(); // has a x3
    const merged = mergeCustomerItems(plan, [{ id: "a", quantity: 5 }, { id: "b", quantity: 2 }], valid);
    expect(merged.items.find((i) => i.catalogue_item_id === "a")?.quantity).toBe(5);
    expect(merged.items.find((i) => i.catalogue_item_id === "b")?.quantity).toBe(2);
  });
  it("keeps a higher agent quantity and ignores unknown ids", () => {
    const merged = mergeCustomerItems(basePlan(), [{ id: "a", quantity: 1 }, { id: "ghost", quantity: 9 }], valid);
    expect(merged.items.find((i) => i.catalogue_item_id === "a")?.quantity).toBe(3);
    expect(merged.items.some((i) => i.catalogue_item_id === "ghost")).toBe(false);
  });
});

describe("checkPlan", () => {
  it("accepts a valid plan", () => expect(() => checkPlan(basePlan(), event, known)).not.toThrow());
  it("rejects allocations over budget", () => {
    const plan = basePlan();
    plan.allocations[0].amount = 5000;
    expect(() => checkPlan(plan, event, known)).toThrow(/exceeds budget/);
  });
  it("rejects invented catalogue items", () => {
    const plan = basePlan();
    plan.items.push({ catalogue_item_id: "ghost", quantity: 1 });
    expect(() => checkPlan(plan, event, known)).toThrow(/Unknown catalogue item ghost/);
  });
});

describe("priceItems", () => {
  it("uses catalogue prices, merges duplicates and totals in cents", () => {
    const plan = basePlan();
    plan.items = [
      { catalogue_item_id: "a", quantity: 3 },
      { catalogue_item_id: "a", quantity: 1 },
      { catalogue_item_id: "b", quantity: 2 },
    ];
    const { lines, total } = priceItems(plan, known);
    expect(lines).toHaveLength(2);
    expect(lines.find((l) => l.catalogueItemId === "a")).toMatchObject({ quantity: 4, unitPrice: 12.5, lineTotal: 50 });
    expect(total).toBe(250);
  });
});
