import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { Payments } from "@/components/payments/payments"
import { auth } from "@/lib/auth"
import { listMethods, listTransactions } from "@/modules/payments/service"

export const metadata: Metadata = { title: "Payments · PartyPlanner" }

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string; ref?: string }> }) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const [transactions, methods, sp] = await Promise.all([listTransactions(session.user.id), listMethods(session.user.id), searchParams])
  const banner = sp.ref && sp.status ? { status: sp.status, reference: sp.ref } : null
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <Payments transactions={transactions} methods={methods} banner={banner} />
    </main>
  )
}
