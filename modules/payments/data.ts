import type { PaymentMethod, Transaction } from "./types"

/**
 * DEV MOCK: swap these for real queries (Payment table / payment provider).
 * Dates are relative to today so the list always looks current.
 */
const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

export function getMockTransactions(): Transaction[] {
  const rows: Omit<Transaction, "id" | "reference">[] = [
    { vendor: "Golden Spoon Catering", event: "Ama's 30th Birthday", description: "Deposit · Feast Package (50%)", amount: 4200, status: "paid", date: daysAgo(2), method: "MTN MoMo ·· 4821" },
    { vendor: "DJ Kobby Beats", event: "Ama's 30th Birthday", description: "Full payment · Party Pack", amount: 1800, status: "pending", date: daysAgo(3), method: "MTN MoMo ·· 4821" },
    { vendor: "Bloom & Co Decor", event: "Ama's 30th Birthday", description: "Deposit · Balloon Arch Suite", amount: 1500, status: "paid", date: daysAgo(6), method: "Visa ·· 4242" },
    { vendor: "Lens & Light Studio", event: "Kofi & Efua's Engagement", description: "Deposit · Half-day coverage", amount: 900, status: "paid", date: daysAgo(9), method: "Visa ·· 4242" },
    { vendor: "Sweet Tooth Bakery", event: "Baby Shower for Naa", description: "Full payment · Tiered cake", amount: 650, status: "refunded", date: daysAgo(12), method: "Telecel Cash ·· 0097" },
    { vendor: "The Palm Terrace", event: "Kofi & Efua's Engagement", description: "Venue hire · Balance", amount: 6000, status: "paid", date: daysAgo(16), method: "Visa ·· 4242" },
    { vendor: "Sweet Tooth Bakery", event: "Baby Shower for Naa", description: "Replacement cake · Deposit", amount: 325, status: "paid", date: daysAgo(18), method: "Telecel Cash ·· 0097" },
    { vendor: "Lens & Light Studio", event: "Baby Shower for Naa", description: "Photo booth · Full payment", amount: 750, status: "pending", date: daysAgo(21), method: "MTN MoMo ·· 4821" },
    { vendor: "Golden Spoon Catering", event: "Baby Shower for Naa", description: "Tasting session", amount: 250, status: "paid", date: daysAgo(30), method: "MTN MoMo ·· 4821" },
  ]
  return rows.map((r, i) => ({ ...r, id: `tx-${i + 1}`, reference: `PP-${(48210 + i * 37).toString(36).toUpperCase()}` }))
}

export function getMockMethods(): PaymentMethod[] {
  return [
    { id: "pm-1", kind: "momo", network: "mtn", number: "024 123 4821", holder: "Guest", isDefault: true },
    { id: "pm-2", kind: "card", brand: "Visa", last4: "4242", expiry: "08/28", holder: "Guest", isDefault: false },
    { id: "pm-3", kind: "momo", network: "telecel", number: "050 555 0097", holder: "Guest", isDefault: false },
  ]
}
