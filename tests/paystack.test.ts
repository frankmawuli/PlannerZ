import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { isValidWebhookSignature, toPesewas } from "@/lib/paystack";

const body = JSON.stringify({ event: "charge.success", data: { reference: "PP-1" } });

describe("paystack", () => {
  beforeEach(() => {
    process.env.PAYSTACK_SECRET_KEY = "sk_test_unit";
    process.env.DATABASE_URL = "postgresql://x";
  });

  it("accepts a correct HMAC-SHA512 signature", () => {
    const sig = createHmac("sha512", "sk_test_unit").update(body).digest("hex");
    expect(isValidWebhookSignature(body, sig)).toBe(true);
  });

  it("rejects missing, wrong, or body-tampered signatures", () => {
    const sig = createHmac("sha512", "sk_test_unit").update(body).digest("hex");
    expect(isValidWebhookSignature(body, null)).toBe(false);
    expect(isValidWebhookSignature(body, "deadbeef")).toBe(false);
    expect(isValidWebhookSignature(body + " ", sig)).toBe(false);
  });

  it("converts cedis to pesewas without float drift", () => {
    expect(toPesewas(19.99)).toBe(1999);
    expect(toPesewas(4200)).toBe(420000);
  });
});
