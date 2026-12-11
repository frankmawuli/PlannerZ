import { isValidWebhookSignature } from "@/lib/paystack";
import { markRefunded, settlePayment } from "@/modules/payments/service";
import type { PaystackTransaction } from "@/lib/paystack";

/** Public endpoint called by Paystack. Authenticated only by the HMAC signature of the raw body. */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!isValidWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }
  const event = JSON.parse(raw) as { event: string; data: PaystackTransaction & { transaction_reference?: string } };
  try {
    if (event.event === "charge.success") await settlePayment(event.data);
    else if (event.event === "refund.processed") await markRefunded(event.data.transaction_reference ?? event.data.reference);
  } catch (error) {
    // Unknown references etc. must not trigger endless Paystack retries; real failures (5xx) should.
    console.error("paystack webhook", error);
    if (!(error as { status?: number }).status || (error as { status: number }).status >= 500) return Response.json({ error: "retry" }, { status: 500 });
  }
  return Response.json({ received: true });
}
