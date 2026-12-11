import { handle } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { listTransactions } from "@/modules/payments/service";

export const GET = handle(async (request: Request) => {
  const user = await requireUser();
  const status = new URL(request.url).searchParams.get("status") ?? undefined;
  return Response.json({ transactions: await listTransactions(user.id, status) });
});
