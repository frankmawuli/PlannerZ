import { describe, expect, it } from "vitest";
import { calculateBudgetMetrics } from "@/modules/budgets/calculations";
import { REQUIRED_CATEGORIES, validateActivities, validateAllocations } from "@/modules/budgets/validate";

const allocs = (amount: number) => REQUIRED_CATEGORIES.map((category) => ({ category, amount }));

describe("calculateBudgetMetrics", () => {
  it("flags totals over budget", () => {
    expect(calculateBudgetMetrics(1000.01, 1000)).toEqual({ budgetVariance: 0.01, withinBudget: false });
  });
  it("accepts exact budget and avoids float drift", () => {
    expect(calculateBudgetMetrics(0.1 + 0.2, 0.3).withinBudget).toBe(true);
  });
  it("returns nulls without a budget", () => {
    expect(calculateBudgetMetrics(10, null)).toEqual({ budgetVariance: null, withinBudget: null });
  });
});

describe("validateAllocations", () => {
  it("passes when all categories present and within budget", () => {
    expect(validateAllocations(allocs(100), 600)).toEqual([]);
  });
  it("reports over-budget allocations", () => {
    expect(validateAllocations(allocs(101), 600).join()).toMatch(/exceeds budget/);
  });
  it("reports missing and duplicate categories", () => {
    const problems = validateAllocations([{ category: "venue_setup", amount: 1 }, { category: "venue_setup", amount: 1 }], 100);
    expect(problems.join()).toMatch(/Duplicate/);
    expect(problems.join()).toMatch(/Missing allocation category food_beverage/);
  });
});

describe("validateActivities", () => {
  it("passes an ordered schedule inside the window", () => {
    const a = [
      { title: "Welcome", start: "14:00", end: "14:30" },
      { title: "Cake", start: "14:30", end: "15:00" },
    ];
    expect(validateActivities(a, 180, "14:00")).toEqual([]);
  });
  it("detects overlap, inverted times and window overrun", () => {
    const problems = validateActivities(
      [
        { title: "A", start: "14:00", end: "15:00" },
        { title: "B", start: "14:30", end: "14:00" },
        { title: "C", start: "16:30", end: "18:00" },
      ],
      180,
      "14:00",
    );
    expect(problems.join()).toMatch(/overlaps/);
    expect(problems.join()).toMatch(/ends before it starts/);
    expect(problems.join()).toMatch(/past the event end/);
  });
});
