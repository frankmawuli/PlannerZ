import { toCents } from "./calculations";

export type AllocationInput = { category: string; amount: number };
export type ActivityInput = { title: string; start: string; end: string };

export const REQUIRED_CATEGORIES = [
  "venue_setup",
  "food_beverage",
  "decorations",
  "entertainment",
  "photography_media",
  "logistics_misc",
] as const;

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Returns a list of human-readable problems; empty means valid. */
export function validateAllocations(allocations: AllocationInput[], budget: number): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  let totalCents = 0;
  for (const a of allocations) {
    if (seen.has(a.category)) problems.push(`Duplicate allocation category ${a.category}`);
    seen.add(a.category);
    totalCents += toCents(a.amount);
  }
  for (const category of REQUIRED_CATEGORIES) {
    if (!seen.has(category)) problems.push(`Missing allocation category ${category}`);
  }
  if (totalCents > toCents(budget)) {
    problems.push(`Allocations total ${totalCents / 100} exceeds budget ${budget}`);
  }
  return problems;
}

export function validateActivities(activities: ActivityInput[], durationMin: number, startTime: string | null): string[] {
  const problems: string[] = [];
  const sorted = [...activities].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  sorted.forEach((activity, index) => {
    const start = toMinutes(activity.start);
    const end = toMinutes(activity.end);
    if (end <= start) problems.push(`Activity "${activity.title}" ends before it starts`);
    if (index > 0 && start < toMinutes(sorted[index - 1].end)) {
      problems.push(`Activity "${activity.title}" overlaps "${sorted[index - 1].title}"`);
    }
  });
  if (startTime && sorted.length > 0) {
    const windowEnd = toMinutes(startTime) + durationMin;
    if (toMinutes(sorted[0].start) < toMinutes(startTime)) problems.push("Schedule starts before the event start time");
    if (toMinutes(sorted[sorted.length - 1].end) > windowEnd) problems.push("Schedule runs past the event end");
  }
  return problems;
}
