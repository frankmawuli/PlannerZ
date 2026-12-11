import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { regenerate } from "@/modules/events/service";

export const POST = handle(async (_request: Request, ctx: RouteContext<"/api/events/[id]/generations">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const result = await regenerate(user.id, id);
  return Response.json(result, { status: result.duplicate ? 200 : 202 });
});
