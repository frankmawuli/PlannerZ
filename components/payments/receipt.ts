import type { Transaction } from "@/modules/payments/types"

const fmt = (n: number) => `GHS ${n.toLocaleString("en")}`

/** DEV MOCK: a plain-text receipt. The real version streams a PDF from the server. */
export function downloadReceipt(t: Transaction) {
  const refund = t.status === "refunded"
  const lines = [
    "PARTYPLANNER",
    refund ? "REFUND RECEIPT" : "PAYMENT RECEIPT",
    "------------------------------",
    `Reference : ${t.reference}`,
    `Date      : ${t.date}`,
    `Vendor    : ${t.vendor}`,
    `Event     : ${t.event}`,
    `Item      : ${t.description}`,
    `Method    : ${t.method}`,
    "------------------------------",
    `${refund ? "Refunded" : "Paid"}    : ${fmt(t.amount)}`,
    "",
    "Dev mode sample receipt.",
  ]
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain" }))
  const a = document.createElement("a")
  a.href = url
  a.download = `receipt-${t.reference}.txt`
  a.click()
  URL.revokeObjectURL(url)
}
