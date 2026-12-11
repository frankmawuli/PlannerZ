import { handle } from "@/lib/http";
import { getAvailability, monthSchema } from "@/modules/vendors/service";

export const GET = handle(async (request: Request, ctx: RouteContext<"/api/vendors/[id]/availability">) => {
  const { id } = await ctx.params;
  const fallback = new Date().toISOString().slice(0, 7);
  const month = monthSchema.parse(new URL(request.url).searchParams.get("month") ?? fallback);
  return Response.json(await getAvailability(id, month));
});
