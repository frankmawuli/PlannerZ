export const CATEGORIES = [
  "venue_setup",
  "food_beverage",
  "decorations",
  "entertainment",
  "photography_media",
  "logistics_misc",
] as const
export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_META: Record<Category, { label: string; short: string; color: string }> = {
  venue_setup: { label: "Venue & setup", short: "Venue", color: "#7B61FF" },
  food_beverage: { label: "Food & drinks", short: "Food", color: "#FF4D6D" },
  decorations: { label: "Decorations", short: "Decor", color: "#FFD166" },
  entertainment: { label: "Entertainment", short: "Fun", color: "#06D6A0" },
  photography_media: { label: "Photo & video", short: "Photo", color: "#FF8FA3" },
  logistics_misc: { label: "Logistics & extras", short: "Logistics", color: "#9C8CFF" },
}

export const ESSENTIALS = [
  { key: "food", label: "Food", hint: "Catering for every guest" },
  { key: "drinks", label: "Drinks", hint: "Soft drinks and a bar" },
  { key: "cake", label: "Cake", hint: "A show-stopper" },
  { key: "seating", label: "Seating & tables", hint: "Chairs and tables" },
  { key: "cleanup", label: "Clean-up crew", hint: "Leave no trace" },
  { key: "security", label: "Security", hint: "Guards on the door" },
  { key: "transport", label: "Transport", hint: "Delivery and setup" },
] as const
export type EssentialKey = (typeof ESSENTIALS)[number]["key"]

export type PlanContext = { guests: number; durationMin: number; budget: number; eventType: string }

export type CatalogueEntry = {
  id: string
  kind: "product" | "service"
  name: string
  category: Category
  unitPrice: number
  unitLabel: string
  tier: "essential" | "nice" | "premium"
  /** If the customer ticks this essential, the item is always included. */
  essential?: EssentialKey
  /** Sensible quantity for the party size. */
  qty: (c: PlanContext) => number
  reason: string
}

export type PlannerConfig = {
  templateId: string
  name: string
  eventType: string
  date: string
  startTime: string
  durationMin: number
  guests: number
  budget: number
  currency: string
  location: string
  services: Category[]
  essentials: EssentialKey[]
  notes: string
}

export type SelectedItem = { id: string; quantity: number }

export type PlanLine = {
  id: string
  name: string
  kind: "product" | "service"
  category: Category
  unitPrice: number
  unitLabel: string
  quantity: number
  lineTotal: number
  source: "customer" | "agent"
  reason: string
}

export type PartyPlan = {
  id: "lean" | "recommended"
  title: string
  tagline: string
  summary: string
  items: PlanLine[]
  allocations: { category: Category; amount: number }[]
  activities: { title: string; start: string; end: string }[]
  total: number
  budget: number
  variance: number
  withinBudget: boolean
  percentUsed: number
  highlights: string[]
  omitted: { name: string; saves: number }[]
  /** Database id of the generated plan (set when it comes from the real agent). */
  planId?: string
}

export type ToolCall = { tool: string; input: string; result: string }

