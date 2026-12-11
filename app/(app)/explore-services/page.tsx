import type { Metadata } from "next"

import { Explore } from "@/components/services/explore"

export const metadata: Metadata = { title: "Explore Services · PartyPlanner" }

export default function ExploreServicesPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <Explore />
    </main>
  )
}
