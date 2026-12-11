import { HttpError, handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { planInclude } from "@/modules/events/plan-include";

export const GET = handle(async (_request: Request, ctx: RouteContext<"/api/generation/[runId]">) => {
  const user = await requireUser();
  const { runId } = await ctx.params;
  const run = await prisma.generationRun.findUnique({ where: { id: runId }, include: { plan: { include: planInclude } } });
  if (!run || run.userId !== user.id) throw new HttpError(404, "Generation run not found");
  return Response.json({
    run: {
      id: run.id,
      eventId: run.eventId,
      status: run.status,
      attempts: run.attempts,
      model: run.model,
      errorMessage: run.errorMessage,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
      plan: run.plan,
    },
  });
});
