export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function calculateBudgetMetrics(total: number, budget: number | null) {
  if (budget === null) return { budgetVariance: null, withinBudget: null };
  const varianceCents = toCents(total) - toCents(budget);
  return { budgetVariance: fromCents(varianceCents), withinBudget: varianceCents <= 0 };
}
