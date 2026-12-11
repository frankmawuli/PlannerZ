import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { MyEvents } from "@/components/my-events/my-events"
import { auth } from "@/lib/auth"
import { listMyEvents } from "@/modules/my-events/service"

export const metadata: Metadata = { title: "My Events · PartyPlanner" }

export default async function MyEventsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const { events } = await listMyEvents(session.user.id, { page: 1, limit: 100 })
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <MyEvents plans={events} />
    </main>
  )
}
