import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";
import { HttpError } from "./http";

const BASE = "https://api.paystack.co";

type PaystackResponse<T> = { status: boolean; message: string; data: T };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const key = env.PAYSTACK_SECRET_KEY;
  if (!key) throw new HttpError(503, "Payments are not configured");
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init?.headers },
  });
  const json = (await res.json().catch(() => null)) as PaystackResponse<T> | null;
  if (!res.ok || !json?.status) throw new HttpError(502, json?.message ?? "Payment provider error");
  return json.data;
}

export type PaystackAuthorization = {
  authorization_code: string;
  channel: string;
  card_type?: string;
  brand?: string;
  last4?: string;
  exp_month?: string;
  exp_year?: string;
  bank?: string;
  reusable?: boolean;
  signature?: string;
  account_name?: string | null;
};

export type PaystackTransaction = {
  id: number;
  status: string; // success | failed | abandoned ...
  reference: string;
  amount: number; // pesewas
  currency: string;
  channel: string;
  paid_at?: string | null;
  authorization?: PaystackAuthorization;
  customer?: { email: string };
};

export const toPesewas = (amount: number) => Math.round(amount * 100);

export const initializeTransaction = (body: {
  email: string;
  amount: number;
  reference: string;
  callback_url: string;
  currency?: string;
  channels?: string[];
  metadata?: Record<string, unknown>;
}) =>
  call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({ currency: "GHS", channels: ["card", "mobile_money"], ...body, amount: toPesewas(body.amount) }),
  });

export const verifyTransaction = (reference: string) =>
  call<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);

export const refundTransaction = (reference: string) =>
  call<unknown>("/refund", { method: "POST", body: JSON.stringify({ transaction: reference }) });

/** Paystack signs the raw body with HMAC-SHA512 using the secret key. */
export function isValidWebhookSignature(rawBody: string, signature: string | null): boolean {
  const key = env.PAYSTACK_SECRET_KEY;
  if (!key || !signature) return false;
  const expected = createHmac("sha512", key).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
