import { handle } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { refundPayment } from "@/modules/payments/service";

export const POST = handle(async (_request: Request, ctx: RouteContext<"/api/payments/[id]/refund">) => {
  await requireAdmin();
  const { id } = await ctx.params;
  await refundPayment(id);
  return Response.json({ ok: true });
});
