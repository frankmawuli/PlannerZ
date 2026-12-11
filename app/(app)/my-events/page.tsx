import type { Metadata } from "next"

import { MyEvents } from "@/components/my-events/my-events"

export const metadata: Metadata = { title: "My Events · PartyPlanner" }

export default function MyEventsPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <MyEvents />
    </main>
  )
}
