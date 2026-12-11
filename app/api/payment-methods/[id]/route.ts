import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { deleteMethod } from "@/modules/payments/service";

export const DELETE = handle(async (_request: Request, ctx: RouteContext<"/api/payment-methods/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await deleteMethod(user.id, id);
  return Response.json({ ok: true });
});
