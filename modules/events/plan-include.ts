export const planInclude = {
  activities: { orderBy: { sortOrder: "asc" } },
  allocations: true,
  items: { include: { catalogueItem: { select: { name: true, kind: true, category: true } } } },
} as const;
