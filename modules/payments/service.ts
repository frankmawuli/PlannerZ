import { randomInt } from "node:crypto";
import { z } from "zod";
import type { Transaction } from "@/generated/prisma/client";
import { env } from "@/lib/env";
import { HttpError } from "@/lib/http";
import { initializeTransaction, refundTransaction, verifyTransaction, toPesewas, type PaystackAuthorization, type PaystackTransaction } from "@/lib/paystack";
import { prisma } from "@/lib/prisma";
import type { MomoNetwork } from "./types";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export const initializeSchema = z.union([z.object({ planId: z.string().min(1) }), z.object({ requestId: z.string().min(1) })]);

export const serializeTransaction = (t: Transaction) => ({
  id: t.id,
  reference: t.reference,
  vendor: t.vendor,
  event: t.eventName,
  description: t.description,
  amount: Number(t.amount),
  currency: t.currency,
  status: t.status,
  date: (t.paidAt ?? t.createdAt).toISOString(),
  method: t.method ?? "",
});

/** Creates a pending Transaction (amount always comes from the DB, never the client) and a Paystack checkout. */
export async function initializePayment(userId: string, email: string | null, input: z.infer<typeof initializeSchema>) {
  if (!email) throw new HttpError(400, "An email address is required to pay");
  let amount: number;
  let currency = "GHS";
  let row: { planId?: string; eventId?: string; vendor: string; eventName: string; description: string };

  if ("planId" in input) {
    const plan = await prisma.plan.findUnique({ where: { id: input.planId }, include: { event: true } });
    if (!plan || plan.event.userId !== userId) throw new HttpError(404, "Plan not found");
    if (!plan.reference) throw new HttpError(409, "Confirm the plan before paying");
    if (await prisma.transaction.findFirst({ where: { planId: plan.id, status: "paid" } })) throw new HttpError(409, "This plan is already paid");
    amount = Number(plan.estimatedTotal);
    currency = plan.currency;
    row = { planId: plan.id, eventId: plan.eventId, vendor: "PartyPlanner", eventName: plan.event.name, description: `Event plan ${plan.reference}` };
  } else {
    const req = await prisma.vendorRequest.findUnique({ where: { id: input.requestId }, include: { vendor: true, package: true } });
    if (!req || req.userId !== userId) throw new HttpError(404, "Request not found");
    if (!req.package) throw new HttpError(400, "Pick a package before paying");
    const ev = req.eventId ? await prisma.event.findUnique({ where: { id: req.eventId }, select: { name: true } }) : null;
    amount = Number(req.package.price);
    row = { eventId: req.eventId ?? undefined, vendor: req.vendor.name, eventName: ev?.name ?? "", description: `${req.package.name} package · ${req.reference}` };
  }
  if (amount <= 0) throw new HttpError(400, "Nothing to pay");

  const reference = `PP-${code(10)}`;
  const callback_url = `${env.APP_URL}/api/payments/verify`;
  const init = await initializeTransaction({ email, amount, currency, reference, callback_url, metadata: { userId, planId: row.planId } });
  const tx = await prisma.transaction.create({
    data: { reference, userId, planId: row.planId, eventId: row.eventId, vendor: row.vendor, eventName: row.eventName, description: row.description, amount, currency, paystackAccessCode: init.access_code },
  });
  return { transactionId: tx.id, reference, authorizationUrl: init.authorization_url };
}

function describeMethod(auth?: PaystackAuthorization) {
  if (!auth) return null;
  if (auth.channel === "card") return `${auth.brand ?? "Card"} ·· ${auth.last4 ?? ""}`.trim();
  if (auth.channel === "mobile_money") return `${auth.bank ?? "Mobile Money"} ·· ${auth.last4 ?? ""}`.trim();
  return auth.channel;
}

function momoNetwork(bank?: string) {
  const b = (bank ?? "").toLowerCase();
  if (b.includes("mtn")) return "mtn";
  if (b.includes("airtel") || b.includes("tigo")) return "airteltigo";
  return "telecel"; // Vodafone is now Telecel
}

async function saveMethod(userId: string, auth: PaystackAuthorization, holder: string) {
  if (!auth.reusable || !auth.authorization_code) return;
  if (auth.channel !== "card" && auth.channel !== "mobile_money") return;
  if (await prisma.paymentMethod.findUnique({ where: { paystackAuthCode: auth.authorization_code } })) return;
  // Same physical card paid for again: Paystack gives a different code but the same signature.
  if (auth.signature && (await prisma.paymentMethod.findFirst({ where: { userId, signature: auth.signature } }))) return;
  const hasDefault = (await prisma.paymentMethod.count({ where: { userId, isDefault: true } })) > 0;
  await prisma.paymentMethod.create({
    data: {
      userId,
      holder,
      isDefault: !hasDefault,
      paystackAuthCode: auth.authorization_code,
      signature: auth.signature,
      ...(auth.channel === "card"
        ? { kind: "card", brand: auth.brand ?? auth.card_type?.trim(), last4: auth.last4, expiry: auth.exp_month && auth.exp_year ? `${auth.exp_month}/${auth.exp_year.slice(-2)}` : undefined }
        : { kind: "momo", network: momoNetwork(auth.bank), number: `·· ${auth.last4 ?? ""}`.trim() }),
    },
  });
}

/**
 * Applies a Paystack result to our Transaction. Safe to call repeatedly (verify callback + webhook):
 * only a pending transaction changes, so a payment is credited once.
 */
export async function settlePayment(data: PaystackTransaction) {
  const tx = await prisma.transaction.findUnique({ where: { reference: data.reference }, include: { user: { select: { name: true } } } });
  if (!tx) throw new HttpError(404, "Unknown transaction");
  if (tx.status !== "pending") return tx;

  if (data.status === "success") {
    if (data.amount !== toPesewas(Number(tx.amount)) || data.currency !== tx.currency) {
      await prisma.transaction.updateMany({ where: { id: tx.id, status: "pending" }, data: { status: "failed" } });
      throw new HttpError(409, "Paid amount does not match the order");
    }
    const { count } = await prisma.transaction.updateMany({
      where: { id: tx.id, status: "pending" },
      data: { status: "paid", paidAt: data.paid_at ? new Date(data.paid_at) : new Date(), channel: data.channel, method: describeMethod(data.authorization) },
    });
    if (count === 1) {
      if (data.authorization) await saveMethod(tx.userId, data.authorization, tx.user.name ?? "Account holder");
      await prisma.notification.create({ data: { userId: tx.userId, title: "Payment received", body: `${tx.currency} ${Number(tx.amount).toLocaleString()} for ${tx.description} was confirmed.` } });
    }
  } else if (data.status === "failed" || data.status === "abandoned") {
    await prisma.transaction.updateMany({ where: { id: tx.id, status: "pending" }, data: { status: "failed" } });
  }
  return prisma.transaction.findUniqueOrThrow({ where: { reference: data.reference }, include: { user: { select: { name: true } } } });
}

export async function verifyPayment(reference: string) {
  return settlePayment(await verifyTransaction(reference));
}

export async function markRefunded(reference: string) {
  await prisma.transaction.updateMany({ where: { reference, status: "paid" }, data: { status: "refunded" } });
}

export async function refundPayment(transactionId: string) {
  const tx = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!tx) throw new HttpError(404, "Transaction not found");
  if (tx.status !== "paid") throw new HttpError(409, "Only paid transactions can be refunded");
  await refundTransaction(tx.reference);
  await markRefunded(tx.reference);
}

export async function listTransactions(userId: string, status?: string) {
  const rows = await prisma.transaction.findMany({
    where: { userId, ...(status && ["paid", "pending", "failed", "refunded"].includes(status) && { status: status as Transaction["status"] }) },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(serializeTransaction);
}

export function receiptText(t: Transaction) {
  return [
    "PartyPlanner receipt",
    "--------------------",
    `Reference:   ${t.reference}`,
    `Date:        ${(t.paidAt ?? t.createdAt).toISOString().slice(0, 10)}`,
    `Vendor:      ${t.vendor}`,
    `Event:       ${t.eventName}`,
    `Description: ${t.description}`,
    `Method:      ${t.method ?? "-"}`,
    `Status:      ${t.status}`,
    `Amount:      ${t.currency} ${Number(t.amount).toFixed(2)}`,
  ].join("\n");
}

export const serializeMethod = (m: { id: string; kind: string; network: string | null; number: string | null; brand: string | null; last4: string | null; expiry: string | null; holder: string; isDefault: boolean }) =>
  m.kind === "momo"
    ? { id: m.id, kind: "momo" as const, network: (m.network ?? "mtn") as MomoNetwork, number: m.number ?? "", holder: m.holder, isDefault: m.isDefault }
    : { id: m.id, kind: "card" as const, brand: m.brand ?? "Card", last4: m.last4 ?? "", expiry: m.expiry ?? "", holder: m.holder, isDefault: m.isDefault };

export async function listMethods(userId: string) {
  return (await prisma.paymentMethod.findMany({ where: { userId }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] })).map(serializeMethod);
}

export async function setDefaultMethod(userId: string, id: string) {
  const m = await prisma.paymentMethod.findUnique({ where: { id } });
  if (!m || m.userId !== userId) throw new HttpError(404, "Payment method not found");
  await prisma.$transaction([
    prisma.paymentMethod.updateMany({ where: { userId }, data: { isDefault: false } }),
    prisma.paymentMethod.update({ where: { id }, data: { isDefault: true } }),
  ]);
}

export async function deleteMethod(userId: string, id: string) {
  const m = await prisma.paymentMethod.findUnique({ where: { id } });
  if (!m || m.userId !== userId) throw new HttpError(404, "Payment method not found");
  await prisma.paymentMethod.delete({ where: { id } });
  if (m.isDefault) {
    const next = await prisma.paymentMethod.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
    if (next) await prisma.paymentMethod.update({ where: { id: next.id }, data: { isDefault: true } });
  }
}
