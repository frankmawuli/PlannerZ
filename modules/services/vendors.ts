import type { MockEvent, Vendor, VendorCategory, VendorPackage, VendorReview } from "./types"
import { CATEGORY_INFO } from "./types"

/**
 * DEV MOCK: vendor directory, reviews and availability are generated locally.
 * Replace getVendors()/getVendor()/availabilityOn() with real queries when the marketplace backend exists.
 */

export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

type Seed = [id: string, name: string, category: VendorCategory, location: string, rating: number, reviews: number, price: number, tagline: string]

const SEEDS: Seed[] = [
  ["mama-efuas-kitchen", "Mama Efua's Kitchen", "catering", "Accra", 4.9, 312, 2800, "Jollof, kelewele and warm Ghanaian hospitality"],
  ["golden-spoon", "Golden Spoon Catering", "catering", "Kumasi", 4.6, 148, 2200, "Buffets and plated dinners for any crowd"],
  ["tema-grill-house", "Tema Grill House", "catering", "Tema", 4.4, 96, 1800, "Smoky suya, grills and finger food"],
  ["coastline-feasts", "Coastline Feasts", "catering", "Takoradi", 4.7, 121, 3200, "Seafood spreads straight from the coast"],
  ["dj-kwesi-vibes", "DJ Kwesi Vibes", "dj", "Accra", 4.8, 276, 1500, "Afrobeats, highlife and dancefloor magic"],
  ["afrobeat-collective", "Afrobeat Collective", "dj", "Accra", 4.7, 188, 3200, "A live band and DJ in one unforgettable set"],
  ["kumasi-sound-lab", "Kumasi Sound Lab", "dj", "Kumasi", 4.5, 102, 1200, "Crisp sound and a crowd-reading DJ"],
  ["cape-coast-beats", "Cape Coast Beats", "dj", "Cape Coast", 4.3, 64, 1000, "Feel-good sets for beach and backyard parties"],
  ["blush-and-bloom", "Blush & Bloom Decor", "decor", "Accra", 4.9, 233, 2400, "Florals, drapes and dreamy styling"],
  ["balloon-bazaar", "Balloon Bazaar", "decor", "Tema", 4.6, 175, 900, "Balloon arches, garlands and colour pops"],
  ["royal-drapes", "Royal Drapes & Lights", "decor", "Kumasi", 4.7, 140, 3600, "Grand ceilings, chandeliers and warm lighting"],
  ["festive-fiesta", "Festive Fiesta Decor", "decor", "Takoradi", 4.2, 58, 1100, "Themed decor that fits any budget"],
  ["palm-court-hall", "Palm Court Hall", "venue", "Accra", 4.7, 164, 6500, "A bright hall with a lush garden courtyard"],
  ["garden-terrace", "Garden Terrace", "venue", "Kumasi", 4.8, 92, 5200, "Open-air terrace with string-light evenings"],
  ["seaside-pavilion", "Seaside Pavilion", "venue", "Cape Coast", 4.6, 77, 7800, "Ocean views and a breezy covered pavilion"],
  ["skyline-rooftop", "Skyline Rooftop", "venue", "Accra", 4.5, 131, 9500, "City lights, a bar and a rooftop dancefloor"],
  ["snap-and-sparkle", "Snap & Sparkle Studio", "photography", "Accra", 4.9, 289, 1600, "Candid, colourful photos you'll actually print"],
  ["golden-hour-films", "Golden Hour Films", "photography", "Accra", 4.8, 143, 2800, "Photo and cinematic highlight reels"],
  ["lens-of-joy", "Lens of Joy", "photography", "Kumasi", 4.5, 87, 1200, "Joyful event photography, fast delivery"],
  ["frame-by-frame", "Frame by Frame", "photography", "Tema", 4.3, 52, 900, "Honest, affordable coverage for small events"],
  ["sugar-cloud-bakery", "Sugar Cloud Bakery", "cake", "Accra", 4.9, 341, 650, "Showstopper cakes with a soft, moist crumb"],
  ["cake-from-heaven", "Cake from Heaven", "cake", "Accra", 4.7, 201, 800, "Tiered cakes and cupcake towers"],
  ["kumasi-cake-lab", "Kumasi Cake Lab", "cake", "Kumasi", 4.5, 109, 550, "Custom flavours and clean modern designs"],
  ["sweet-tooth-studio", "Sweet Tooth Studio", "cake", "Takoradi", 4.4, 70, 480, "Cupcakes, cookies and celebration cakes"],
]

const INCLUDES: Record<VendorCategory, [string[], string[], string[]]> = {
  catering: [["Buffet service for up to 30 guests", "Two mains, two sides", "Serving staff for 3 hours"], ["Everything in Essential", "Starter and dessert table", "Chafing dishes and linen", "Serving staff for 5 hours"], ["Everything in Signature", "Live carving or grill station", "Custom menu tasting", "Dedicated event captain"]],
  dj: [["3-hour DJ set", "Speakers and microphone", "Custom playlist"], ["4-hour DJ set", "MC services", "Dance floor lighting"], ["6-hour set with live percussion", "Full lighting rig", "Pre-event planning call"]],
  decor: [["Entrance and table styling", "Balloon garland", "Setup and teardown"], ["Everything in Essential", "Themed backdrop", "Centrepieces for every table", "Fairy light curtain"], ["Everything in Signature", "Floral installation", "Ceiling drapes and lighting", "On-site stylist"]],
  venue: [["Venue hire for 6 hours", "Tables and chairs", "Basic sound system"], ["Venue hire for 10 hours", "Setup crew", "Stage and lighting", "Parking for 40 cars"], ["Full-day access", "Bridal and prep suites", "Bar area", "Dedicated venue manager"]],
  photography: [["3 hours of coverage", "150 edited photos", "Online gallery"], ["5 hours of coverage", "300 edited photos", "Photo booth with props"], ["8 hours, two photographers", "Highlight video", "Printed album"]],
  cake: [["Single-tier cake serving 20", "Choice of 3 flavours", "Free local delivery"], ["Two-tier cake serving 50", "Custom topper", "Cupcake dozen"], ["Three-tier showpiece serving 100", "Hand-painted detail", "Dessert table styling"]],
}

const PACKAGE_NAMES = ["Essential", "Signature", "Premium"] as const
const MULT = [1, 1.8, 3.1] as const

const REVIEW_TEXT: Record<VendorCategory, string[]> = {
  catering: ["The food disappeared in minutes. Guests are still talking about the jollof.", "Professional, on time and the portions were generous.", "They handled our dietary requests without any fuss.", "Beautiful presentation and the staff were lovely."],
  dj: ["The dance floor never emptied. Absolute pro.", "Read the room perfectly and the sound was crystal clear.", "Great communication before the event and a flawless set.", "Our grandparents and our friends were all dancing."],
  decor: ["The room looked like a magazine spread. Worth every cedi.", "They matched our colours exactly and set up fast.", "Creative, tidy and so easy to work with.", "The backdrop made our photos pop."],
  venue: ["Spacious, clean and the staff were super helpful.", "Perfect for our guest count with plenty of parking.", "The setting is gorgeous at golden hour.", "Smooth from booking to the last guest leaving."],
  photography: ["We got our gallery in three days and cried looking at it.", "Captured moments we didn't even notice happening.", "Friendly and unobtrusive, guests loved them.", "Colourful, sharp and full of life."],
  cake: ["Tasted even better than it looked.", "The design was exactly what we imagined.", "Delivered fresh and on time. Everyone asked for the baker.", "Moist, not too sweet and beautifully finished."],
}
const AUTHORS = ["Akosua M.", "Daniel O.", "Esi A.", "Kojo B.", "Naana P.", "Yaw T.", "Abena S.", "Michael K."]
const WHEN = ["March 2026", "February 2026", "January 2026", "December 2025", "November 2025", "October 2025"]

const roundTo = (n: number, to: number) => Math.round(n / to) * to

function build([id, name, category, location, rating, reviewCount, price, tagline]: Seed): Vendor {
  const h = hash(id)
  const packages: VendorPackage[] = PACKAGE_NAMES.map((pn, i) => ({
    name: pn,
    price: roundTo(price * MULT[i], 50),
    blurb: ["Everything you need, nothing you don't", "Our most-booked option", "The full experience"][i],
    includes: INCLUDES[category][i],
    popular: i === 1,
  }))
  const reviews: VendorReview[] = Array.from({ length: 4 }, (_, i) => ({
    author: AUTHORS[(h + i * 3) % AUTHORS.length],
    rating: Math.max(3, Math.min(5, Math.round(rating + (((h >> i) & 1) ? 0.2 : -0.3)))),
    text: REVIEW_TEXT[category][(i + h) % 4],
    when: WHEN[(h + i * 2) % WHEN.length],
  }))
  return {
    id, name, category, location, rating, reviewCount, startingPrice: price, tagline,
    priceNote: category === "catering" ? "min. order, up to 30 guests" : category === "venue" ? "for a 6-hour hire" : "per event",
    about: `${name} is a ${CATEGORY_INFO[category].label.toLowerCase()} specialist based in ${location}. ${tagline}. Every booking is handled by a dedicated coordinator, with clear quotes and no hidden fees. Message them for custom requests or to check availability for your date.`,
    verified: reviewCount > 90,
    years: 3 + (h % 10),
    responseTime: ["Under 1 hour", "Within 2 hours", "Same day"][h % 3],
    capacity: category === "venue" ? `Up to ${[120, 200, 250, 350][h % 4]} guests` : undefined,
    gallery: [h % 7, (h + 2) % 7, (h + 4) % 7, (h + 6) % 7],
    packages,
    reviews,
  }
}

const VENDORS = SEEDS.map(build)
const BY_ID = new Map(VENDORS.map((v) => [v.id, v]))

export const getVendors = () => VENDORS
export const getVendor = (id: string) => BY_ID.get(id)

export type Availability = "available" | "booked" | "past"

export function availabilityOn(v: Vendor, iso: string): Availability {
  const d = new Date(`${iso}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (d < today) return "past"
  const weekend = d.getDay() === 0 || d.getDay() === 6
  const threshold = (weekend ? 55 : 84) - Math.min(15, Math.floor(v.reviewCount / 40))
  return hash(`${v.id}:${iso}`) % 100 < threshold ? "available" : "booked"
}

export function getMockEvents(): MockEvent[] {
  const inDays = (n: number) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  }
  return [
    { id: "ev-birthday", name: "Petter's 30th", type: "Birthday", date: inDays(21), location: "Accra", budget: 15000, guests: 60, needs: ["catering", "dj", "decor", "cake"] },
    { id: "ev-wedding", name: "Ama & Kofi's wedding", type: "Wedding", date: inDays(75), location: "Kumasi", budget: 60000, guests: 150, needs: ["venue", "catering", "photography", "decor", "dj", "cake"] },
    { id: "ev-office", name: "Year-end office party", type: "Corporate", date: inDays(40), location: "Accra", budget: 30000, guests: 80, needs: ["venue", "catering", "dj"] },
  ]
}

export function recommendFor(event: MockEvent, vendors: Vendor[], limit = 8) {
  return vendors
    .map((v) => {
      let score = (v.rating - 4) * 25
      const reasons: string[] = []
      if (event.needs.includes(v.category)) { score += 30; reasons.push(`Your event needs ${CATEGORY_INFO[v.category].label.toLowerCase()}`) }
      else score -= 10
      if (v.location === event.location) { score += 20; reasons.push(`Based in ${v.location}`) }
      if (v.startingPrice <= event.budget * CATEGORY_INFO[v.category].share) { score += 15; reasons.push("Fits your budget") }
      if (availabilityOn(v, event.date) === "available") { score += 15; reasons.push("Free on your date") }
      else score -= 25
      return { vendor: v, score, reasons }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}
