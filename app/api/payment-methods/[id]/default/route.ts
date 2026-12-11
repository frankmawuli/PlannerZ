import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { setDefaultMethod } from "@/modules/payments/service";

export const POST = handle(async (_request: Request, ctx: RouteContext<"/api/payment-methods/[id]/default">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await setDefaultMethod(user.id, id);
  return Response.json({ ok: true });
});
