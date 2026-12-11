import { CATEGORY_INFO, type MockEvent, type Vendor } from "./types"

type Avail = (vendorId: string, iso: string) => "available" | "booked" | "past"

/** Client-side ranking for the "Recommended" row; mirrors recommendForEvent() in modules/vendors/service.ts. */
export function recommendFor(event: MockEvent, vendors: Vendor[], availability: Avail, limit = 8) {
  return vendors
    .map((v) => {
      let score = (v.rating - 4) * 25
      const reasons: string[] = []
      if (event.needs.length === 0 || event.needs.includes(v.category)) {
        score += 30
        if (event.needs.length) reasons.push(`Your event needs ${CATEGORY_INFO[v.category].label.toLowerCase()}`)
      } else score -= 10
      if (v.location === event.location) { score += 20; reasons.push(`Based in ${v.location}`) }
      if (v.startingPrice <= event.budget * CATEGORY_INFO[v.category].share) { score += 15; reasons.push("Fits your budget") }
      if (availability(v.id, event.date) === "available") { score += 15; reasons.push("Free on your date") }
      else score -= 25
      return { vendor: v, score, reasons }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}
