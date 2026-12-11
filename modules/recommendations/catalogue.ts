import { prisma } from "@/lib/prisma";
import type { BudgetCategory } from "@/generated/prisma/client";

export async function searchCatalogue(query?: string, category?: BudgetCategory) {
  const items = await prisma.catalogueItem.findMany({
    where: {
      isActive: true,
      ...(category ? { category } : {}),
      ...(query ? { name: { contains: query, mode: "insensitive" } } : {}),
    },
    take: 40,
    orderBy: { name: "asc" },
  });
  return items.map((item) => ({
    id: item.id,
    kind: item.kind,
    name: item.name,
    category: item.category,
    unit_price: Number(item.unitPrice),
    currency: item.currency,
  }));
}
