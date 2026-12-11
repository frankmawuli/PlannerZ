import { HttpError, handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { planInclude } from "@/modules/events/plan-include";

export const GET = handle(async (_request: Request, ctx: RouteContext<"/api/plans/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const plan = await prisma.plan.findUnique({ where: { id }, include: { ...planInclude, event: true } });
  if (!plan || plan.event.userId !== user.id) throw new HttpError(404, "Plan not found");
  return Response.json({ plan });
});
