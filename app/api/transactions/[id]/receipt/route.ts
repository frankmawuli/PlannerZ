import { HttpError, handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { receiptText } from "@/modules/payments/service";

export const GET = handle(async (_request: Request, ctx: RouteContext<"/api/transactions/[id]/receipt">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const tx = await prisma.transaction.findUnique({ where: { id } });
  if (!tx || tx.userId !== user.id) throw new HttpError(404, "Transaction not found");
  return new Response(receiptText(tx), { headers: { "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="receipt-${tx.reference}.txt"` } });
});
