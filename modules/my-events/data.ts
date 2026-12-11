import { generatePlans, starterItems } from "@/modules/planner/agent"
import { TEMPLATE_BY_ID } from "@/modules/planner/templates"
import type { PartyPlan, PlannerConfig } from "@/modules/planner/types"

export type SavedPlan = {
  id: string
  reference: string
  name: string
  templateId: string
  color: string
  eventType: string
  date: string
  startTime: string
  location: string
  guests: number
  currency: string
  checkedOutAt: string
  chosen: "lean" | "recommended"
  plan: PartyPlan
  /** Set by the API: true once a successful payment exists for this plan. */
  paid?: boolean
}

const iso = (offsetDays: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const SEEDS: { id: string; ref: string; name: string; tpl: string; event: number; bought: number; location: string; guests?: number; chosen: "lean" | "recommended"; start: string }[] = [
  { id: "sp1", ref: "PP-RK3M9", name: "Ama's 30th", tpl: "birthday", event: 18, bought: -6, location: "Accra", guests: 50, chosen: "recommended", start: "18:00" },
  { id: "sp2", ref: "PP-LQ7TA", name: "Kojo & Efua's wedding", tpl: "wedding", event: 64, bought: -12, location: "Kumasi", chosen: "recommended", start: "13:00" },
  { id: "sp3", ref: "PP-R2XN4", name: "Baby Nana's shower", tpl: "baby-shower", event: 5, bought: -20, location: "Tema", chosen: "lean", start: "15:00" },
  { id: "sp4", ref: "PP-L8DW1", name: "Q3 client mixer", tpl: "corporate", event: -34, bought: -70, location: "Accra", chosen: "recommended", start: "17:30" },
  { id: "sp5", ref: "PP-R5HB6", name: "Esi's graduation", tpl: "graduation", event: -85, bought: -120, location: "Cape Coast", chosen: "lean", start: "14:00" },
]

export function getMockMyEvents(): SavedPlan[] {
  // DEV MOCK: sample checked-out plans built with the mock planner. The real version reads confirmed plans from the database.
  return SEEDS.map((s) => {
    const t = TEMPLATE_BY_ID.get(s.tpl)!
    const config: PlannerConfig = {
      templateId: t.id,
      name: s.name,
      eventType: t.eventType,
      date: iso(s.event),
      startTime: s.start,
      durationMin: t.durationMin,
      guests: s.guests ?? t.guests,
      budget: t.budget,
      currency: "GHS",
      location: s.location,
      services: t.services,
      essentials: t.essentials,
      notes: "",
    }
    const { plans } = generatePlans(config, starterItems(config))
    return {
      id: s.id,
      reference: s.ref,
      name: s.name,
      templateId: t.id,
      color: t.color,
      eventType: t.eventType,
      date: config.date,
      startTime: s.start,
      location: s.location,
      guests: config.guests,
      currency: "GHS",
      checkedOutAt: iso(s.bought),
      chosen: s.chosen,
      plan: plans.find((p) => p.id === s.chosen)!,
    }
  })
}
