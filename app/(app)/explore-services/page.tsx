import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { Explore } from "@/components/services/explore"
import { auth } from "@/lib/auth"
import { loadMarketplace } from "@/modules/services/queries"

export const metadata: Metadata = { title: "Explore Services · PartyPlanner" }

export default async function ExploreServicesPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const data = await loadMarketplace(session.user.id)
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <Explore vendors={data.vendors} booked={data.booked} events={data.events} favorites={data.favorites} />
    </main>
  )
}
