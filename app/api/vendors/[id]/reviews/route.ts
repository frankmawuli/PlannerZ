import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { addReview, reviewSchema } from "@/modules/vendors/service";

export const POST = handle(async (request: Request, ctx: RouteContext<"/api/vendors/[id]/reviews">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const review = await addReview(user.id, id, reviewSchema.parse(await request.json()));
  return Response.json({ review }, { status: 201 });
});
