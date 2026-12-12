import type { PartyPlan } from "@/modules/planner/types"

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
