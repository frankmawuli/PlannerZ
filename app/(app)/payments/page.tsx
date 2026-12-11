import type { Metadata } from "next"

import { Payments } from "@/components/payments/payments"

export const metadata: Metadata = { title: "Payments · PartyPlanner" }

export default function PaymentsPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <Payments />
    </main>
  )
}
