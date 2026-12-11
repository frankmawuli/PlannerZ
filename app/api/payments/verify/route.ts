import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/auth";
import { HttpError, handle } from "@/lib/http";
import { verifyPayment } from "@/modules/payments/service";

/** Paystack redirects the browser here (?reference=...&trxref=...). Verifies, then sends the user back to the app. */
export const GET = handle(async (request: Request) => {
  const user = await requireUser();
  const params = new URL(request.url).searchParams;
  const reference = params.get("reference") ?? params.get("trxref");
  if (!reference) throw new HttpError(400, "Missing reference");
  const tx = await verifyPayment(reference);
  if (tx.userId !== user.id) throw new HttpError(404, "Transaction not found");
  const accept = request.headers.get("accept") ?? "";
  if (accept.includes("application/json")) return Response.json({ status: tx.status, reference: tx.reference });
  return NextResponse.redirect(new URL(`/payments?status=${tx.status}&ref=${tx.reference}`, env.APP_URL));
});
