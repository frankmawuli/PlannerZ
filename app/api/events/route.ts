import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createEventSchema } from "@/modules/events/schema";
import { createEventAndRun } from "@/modules/events/service";

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  const input = createEventSchema.parse(await request.json());
  const result = await createEventAndRun(user.id, input);
  return Response.json(result, { status: result.duplicate ? 200 : 202 });
});

export const GET = handle(async () => {
  const user = await requireUser();
  const events = await prisma.event.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { runs: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true } } },
  });
  return Response.json({ events });
});
