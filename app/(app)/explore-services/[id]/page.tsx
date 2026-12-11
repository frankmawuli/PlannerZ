import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { VendorDetail } from "@/components/services/vendor-detail"
import { auth } from "@/lib/auth"
import { getVendorName, loadVendorPage } from "@/modules/services/queries"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const name = await getVendorName((await params).id)
  return { title: name ? `${name} · PartyPlanner` : "Vendor · PartyPlanner" }
}

export default async function VendorPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const data = await loadVendorPage(session.user.id, (await params).id)
  if (!data) notFound()
  return <VendorDetail vendor={data.vendor} events={data.events} favorites={data.favorites} booked={data.booked} distribution={data.distribution} />
}
