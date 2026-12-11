import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { recommendForEvent } from "@/modules/vendors/service";

export const GET = handle(async (request: Request, ctx: RouteContext<"/api/events/[id]/recommendations">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const limit = Math.min(20, Math.max(1, Number(new URL(request.url).searchParams.get("limit")) || 8));
  return Response.json({ recommendations: await recommendForEvent(user.id, id, limit) });
});
