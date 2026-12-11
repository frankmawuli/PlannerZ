import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getMyEvent } from "@/modules/my-events/service";

export const GET = handle(async (_request: Request, ctx: RouteContext<"/api/my-events/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return Response.json({ event: await getMyEvent(user.id, id) });
});
