export const VENDOR_CATEGORIES = ["catering", "dj", "decor", "venue", "photography", "cake"] as const
export type VendorCategory = (typeof VENDOR_CATEGORIES)[number]

export const CATEGORY_INFO: Record<VendorCategory, { label: string; plural: string; tint: string; share: number }> = {
  catering: { label: "Catering", plural: "Caterers", tint: "#FFC2CF", share: 0.3 },
  dj: { label: "DJ", plural: "DJs", tint: "#D9D0FF", share: 0.1 },
  decor: { label: "Decor", plural: "Decorators", tint: "#FFE9A8", share: 0.12 },
  venue: { label: "Venue", plural: "Venues", tint: "#C4F5E6", share: 0.3 },
  photography: { label: "Photography", plural: "Photographers", tint: "#CDEBFF", share: 0.1 },
  cake: { label: "Cake", plural: "Bakers", tint: "#FFD3E0", share: 0.05 },
}

export const LOCATIONS = ["Accra", "Kumasi", "Tema", "Takoradi", "Cape Coast"] as const

export type VendorPackage = { id?: string; name: string; price: number; blurb: string; includes: string[]; popular?: boolean }
export type VendorReview = { author: string; rating: number; text: string; when: string }

export type Vendor = {
  id: string
  name: string
  category: VendorCategory
  location: string
  rating: number
  reviewCount: number
  startingPrice: number
  priceNote: string
  tagline: string
  about: string
  verified: boolean
  years: number
  responseTime: string
  capacity?: string
  gallery: number[]
  packages: VendorPackage[]
  reviews: VendorReview[]
}

export type MockEvent = {
  id: string
  name: string
  type: string
  date: string
  location: string
  budget: number
  guests: number
  needs: VendorCategory[]
}
