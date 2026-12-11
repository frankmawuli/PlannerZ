import { HttpError, handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateEventSchema } from "@/modules/events/schema";

export const PATCH = handle(async (request: Request, ctx: RouteContext<"/api/events/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const input = updateEventSchema.parse(await request.json());
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing || existing.userId !== user.id) throw new HttpError(404, "Event not found");
  const { eventDate, ...rest } = input;
  const event = await prisma.event.update({
    where: { id },
    data: { ...rest, ...(eventDate ? { eventDate: new Date(eventDate) } : {}) },
  });
  return Response.json({ event });
});
