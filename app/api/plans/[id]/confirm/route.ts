import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { confirmPlan, confirmSchema } from "@/modules/my-events/service";

export const POST = handle(async (request: Request, ctx: RouteContext<"/api/plans/[id]/confirm">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const input = confirmSchema.parse(await request.json().catch(() => ({})));
  return Response.json({ plan: await confirmPlan(user.id, id, input) });
});
