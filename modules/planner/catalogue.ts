import type { CatalogueEntry, PlanContext } from "./types"

const ceil = Math.ceil
const guests = (c: PlanContext) => c.guests

/**
 * Planner rules for each catalogue item (default quantity per party size, tier, essential key).
 * Ids and prices are the source of truth for prisma/seed.ts; the agent itself always prices from the database.
 */
export const CATALOGUE: CatalogueEntry[] = [
  { id: "venue-hall", kind: "service", name: "Venue hire (hall)", category: "venue_setup", unitPrice: 3500, unitLabel: "per event", tier: "essential", qty: () => 1, reason: "Every party needs a home base" },
  { id: "stage-sound", kind: "service", name: "Stage and sound setup", category: "venue_setup", unitPrice: 1200, unitLabel: "per event", tier: "nice", qty: () => 1, reason: "Makes speeches and music clear in a big room" },
  { id: "chairs", kind: "product", name: "Chairs", category: "venue_setup", unitPrice: 150, unitLabel: "per 10", tier: "essential", essential: "seating", qty: (c) => ceil(c.guests / 10), reason: "One seat per guest" },
  { id: "tables", kind: "product", name: "Banquet tables", category: "venue_setup", unitPrice: 80, unitLabel: "each", tier: "essential", essential: "seating", qty: (c) => ceil(c.guests / 8), reason: "Seats eight guests per table" },

  { id: "catering", kind: "service", name: "Catering, buffet", category: "food_beverage", unitPrice: 95, unitLabel: "per guest", tier: "essential", essential: "food", qty: guests, reason: "A full meal for every guest" },
  { id: "soft-drinks", kind: "product", name: "Soft drinks crate (24)", category: "food_beverage", unitPrice: 110, unitLabel: "per crate", tier: "essential", essential: "drinks", qty: (c) => ceil(c.guests / 12), reason: "About two drinks per guest" },
  { id: "cake", kind: "product", name: "Celebration cake (large)", category: "food_beverage", unitPrice: 450, unitLabel: "each", tier: "nice", essential: "cake", qty: () => 1, reason: "The photo-worthy moment" },
  { id: "bartender", kind: "service", name: "Bartender", category: "food_beverage", unitPrice: 600, unitLabel: "per event", tier: "nice", qty: () => 1, reason: "Keeps drinks flowing without a queue" },

  { id: "balloon-arch", kind: "product", name: "Balloon arch kit", category: "decorations", unitPrice: 220, unitLabel: "each", tier: "essential", qty: () => 1, reason: "Instant party atmosphere at the entrance" },
  { id: "centrepieces", kind: "product", name: "Table centrepieces", category: "decorations", unitPrice: 45, unitLabel: "each", tier: "nice", qty: (c) => ceil(c.guests / 8), reason: "One per table ties the room together" },
  { id: "backdrop", kind: "service", name: "Themed backdrop design", category: "decorations", unitPrice: 900, unitLabel: "per event", tier: "premium", qty: () => 1, reason: "A hero backdrop for photos" },
  { id: "fairy-lights", kind: "product", name: "Fairy light curtain", category: "decorations", unitPrice: 70, unitLabel: "each", tier: "nice", qty: (c) => Math.max(1, ceil(c.guests / 40)), reason: "Warm glow after sunset" },

  { id: "dj", kind: "service", name: "DJ (4 hours)", category: "entertainment", unitPrice: 1500, unitLabel: "per event", tier: "essential", qty: () => 1, reason: "Music keeps the energy up" },
  { id: "mc", kind: "service", name: "MC / host", category: "entertainment", unitPrice: 800, unitLabel: "per event", tier: "nice", qty: () => 1, reason: "Smooth program and announcements" },
  { id: "live-band", kind: "service", name: "Live band (2 hours)", category: "entertainment", unitPrice: 3200, unitLabel: "per event", tier: "premium", qty: () => 1, reason: "Unforgettable live performance" },
  { id: "kids-entertainer", kind: "service", name: "Kids entertainer", category: "entertainment", unitPrice: 700, unitLabel: "per event", tier: "nice", qty: () => 1, reason: "Keeps the little guests busy" },

  { id: "photographer", kind: "service", name: "Photographer (4 hours)", category: "photography_media", unitPrice: 1400, unitLabel: "per event", tier: "essential", qty: () => 1, reason: "Memories that last" },
  { id: "videographer", kind: "service", name: "Videographer (4 hours)", category: "photography_media", unitPrice: 1800, unitLabel: "per event", tier: "premium", qty: () => 1, reason: "A highlight reel to rewatch" },
  { id: "photo-booth", kind: "service", name: "Photo booth with props", category: "photography_media", unitPrice: 950, unitLabel: "per event", tier: "nice", qty: () => 1, reason: "Guests love it" },

  { id: "transport", kind: "service", name: "Event transport / delivery", category: "logistics_misc", unitPrice: 500, unitLabel: "per event", tier: "essential", essential: "transport", qty: () => 1, reason: "Gets everything there on time" },
  { id: "security", kind: "service", name: "Security guard", category: "logistics_misc", unitPrice: 250, unitLabel: "per guard", tier: "nice", essential: "security", qty: (c) => Math.max(1, ceil(c.guests / 100)), reason: "One guard per 100 guests" },
  { id: "cleaning", kind: "service", name: "Cleaning crew", category: "logistics_misc", unitPrice: 400, unitLabel: "per event", tier: "essential", essential: "cleanup", qty: () => 1, reason: "Wake up to a clean venue" },
]

export const CATALOGUE_BY_ID = new Map(CATALOGUE.map((c) => [c.id, c]))
