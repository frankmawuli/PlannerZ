import { z } from "zod";
import { HttpError, handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const PATCH = handle(async (request: Request, ctx: RouteContext<"/api/notifications/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const { read } = z.object({ read: z.boolean() }).parse(await request.json());
  const { count } = await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { read } });
  if (!count) throw new HttpError(404, "Notification not found");
  return Response.json({ ok: true });
});
