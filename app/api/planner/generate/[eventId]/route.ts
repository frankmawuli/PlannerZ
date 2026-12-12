import { HttpError, handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { presentRun, runInclude } from "@/modules/planner/present";

export const GET = handle(async (_request: Request, ctx: RouteContext<"/api/planner/generate/[eventId]">) => {
  const user = await requireUser();
  const { eventId } = await ctx.params;
  const runs = await prisma.generationRun.findMany({ where: { eventId, userId: user.id }, orderBy: { createdAt: "asc" }, include: runInclude });
  if (runs.length === 0) throw new HttpError(404, "Generation not found");
  const presented = runs.map(presentRun);
  const status = presented.some((r) => r.status === "failed") ? "failed" : presented.every((r) => r.status === "completed") ? "completed" : "running";
  return Response.json({ eventId, status, runs: presented });
});
