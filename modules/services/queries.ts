import { prisma } from "@/lib/prisma"
import { VENDOR_CATEGORIES, type MockEvent, type Vendor, type VendorCategory } from "./types"

type Booked = Record<string, string[]>

const when = (d: Date) => d.toLocaleDateString("en", { month: "long", year: "numeric" })
const iso = (d: Date) => d.toISOString().slice(0, 10)

type VendorRow = Awaited<ReturnType<typeof fetchVendors>>[number]

const fetchVendors = (where?: { id?: string }) =>
  prisma.vendor.findMany({
    where,
    orderBy: [{ rating: "desc" }, { reviewCount: "desc" }],
    include: { packages: { orderBy: { sortOrder: "asc" } }, reviews: { orderBy: { createdAt: "desc" }, take: 50 } },
  })

function toVendor(v: VendorRow): Vendor {
  return {
    id: v.id,
    name: v.name,
    category: v.category as VendorCategory,
    location: v.location,
    rating: v.rating,
    reviewCount: v.reviewCount,
    startingPrice: Number(v.startingPrice),
    priceNote: v.priceNote,
    tagline: v.tagline,
    about: v.about,
    verified: v.verified,
    years: v.years,
    responseTime: v.responseTime,
    capacity: v.capacity ?? undefined,
    gallery: v.gallery,
    packages: v.packages.map((p) => ({ id: p.id, name: p.name, price: Number(p.price), blurb: p.blurb, includes: p.includes, popular: p.popular })),
    reviews: v.reviews.map((r) => ({ author: r.author, rating: r.rating, text: r.text, when: when(r.createdAt) })),
  }
}

async function bookedMap(vendorIds?: string[]): Promise<Booked> {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const rows = await prisma.vendorBookedDate.findMany({ where: { date: { gte: today }, ...(vendorIds && { vendorId: { in: vendorIds } }) }, select: { vendorId: true, date: true } })
  const out: Booked = {}
  for (const r of rows) (out[r.vendorId] ??= []).push(iso(r.date))
  return out
}

/** The user's events, shaped for the "Planning for" picker. */
export async function getPickerEvents(userId: string): Promise<MockEvent[]> {
  const rows = await prisma.event.findMany({ where: { userId, eventDate: { gte: new Date(Date.now() - 86_400_000) } }, orderBy: { eventDate: "asc" }, take: 20 })
  return rows.map((e) => {
    const needs = (e.notes?.startsWith("needs:") ? e.notes.slice(6).split(",") : []).filter((n): n is VendorCategory => (VENDOR_CATEGORIES as readonly string[]).includes(n))
    return { id: e.id, name: e.name, type: e.eventType, date: iso(e.eventDate), location: e.location, budget: Number(e.budget), guests: e.guestCount, needs }
  })
}

const favoriteIds = async (userId: string) => (await prisma.favorite.findMany({ where: { userId }, select: { vendorId: true } })).map((f) => f.vendorId)

export async function loadMarketplace(userId: string) {
  const [vendors, booked, events, favorites] = await Promise.all([fetchVendors(), bookedMap(), getPickerEvents(userId), favoriteIds(userId)])
  return { vendors: vendors.map(toVendor), booked, events, favorites }
}

export async function loadVendorPage(userId: string, id: string) {
  const [rows, events, favorites, booked, hist] = await Promise.all([
    fetchVendors({ id }),
    getPickerEvents(userId),
    favoriteIds(userId),
    bookedMap([id]),
    prisma.vendorReview.groupBy({ by: ["rating"], where: { vendorId: id }, _count: { _all: true } }),
  ])
  if (!rows[0]) return null
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: hist.find((h) => h.rating === stars)?._count._all ?? 0 }))
  return { vendor: toVendor(rows[0]), events, favorites, booked, distribution }
}

export async function getVendorName(id: string) {
  return (await prisma.vendor.findUnique({ where: { id }, select: { name: true } }))?.name ?? null
}
