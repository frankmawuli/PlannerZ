import { handle } from "@/lib/http";
import { optionalUserId } from "@/lib/auth";
import { getVendorDetail } from "@/modules/vendors/service";

export const GET = handle(async (_request: Request, ctx: RouteContext<"/api/vendors/[id]">) => {
  const { id } = await ctx.params;
  return Response.json({ vendor: await getVendorDetail(id, await optionalUserId()) });
});
