import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const GET = handle(async () => {
  const user = await requireUser();
  const plans = await prisma.plan.findMany({
    where: { event: { userId: user.id } },
    orderBy: { createdAt: "desc" },
    include: { event: { select: { id: true, name: true, eventType: true, eventDate: true } } },
  });
  return Response.json({ plans });
});
