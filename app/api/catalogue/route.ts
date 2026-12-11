import { handle } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const GET = handle(async () => {
  const items = await prisma.catalogueItem.findMany({ where: { isActive: true }, orderBy: [{ category: "asc" }, { unitPrice: "asc" }] });
  return Response.json({ items: items.map((i) => ({ ...i, unitPrice: Number(i.unitPrice) })) });
});
