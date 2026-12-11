export type PaymentStatus = "paid" | "pending" | "refunded"

export type Transaction = {
  id: string
  reference: string
  vendor: string
  event: string
  description: string
  amount: number
  status: PaymentStatus
  date: string // ISO
  method: string // human label, e.g. "MTN MoMo ·· 4821"
}

export type MomoNetwork = "mtn" | "telecel" | "airteltigo"

export type PaymentMethod =
  | { id: string; kind: "momo"; network: MomoNetwork; number: string; holder: string; isDefault: boolean }
  | { id: string; kind: "card"; brand: "Visa" | "Mastercard"; last4: string; expiry: string; holder: string; isDefault: boolean }

export const NETWORKS: Record<MomoNetwork, { label: string; color: string; text: string }> = {
  mtn: { label: "MTN MoMo", color: "#FFD166", text: "MTN" },
  telecel: { label: "Telecel Cash", color: "#FF4D6D", text: "TC" },
  airteltigo: { label: "AirtelTigo Money", color: "#7B61FF", text: "AT" },
}
