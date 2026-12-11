import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { VendorDetail } from "@/components/services/vendor-detail"
import { getVendor, getVendors } from "@/modules/services/vendors"

export function generateStaticParams() {
  return getVendors().map((v) => ({ id: v.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const v = getVendor((await params).id)
  return { title: v ? `${v.name} · PartyPlanner` : "Vendor · PartyPlanner" }
}

export default async function VendorPage({ params }: { params: Promise<{ id: string }> }) {
  const vendor = getVendor((await params).id)
  if (!vendor) notFound()
  return <VendorDetail vendor={vendor} />
}
