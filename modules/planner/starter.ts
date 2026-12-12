import { CATALOGUE } from "./catalogue"
import { TEMPLATE_BY_ID } from "./templates"
import type { PlanContext, PlannerConfig, SelectedItem } from "./types"

export const planContext = (c: PlannerConfig): PlanContext => ({
  guests: c.guests,
  durationMin: c.durationMin,
  budget: c.budget,
  eventType: c.eventType,
})

/** Items a customer would reasonably start with: template extras plus the essentials and services they ticked. Plain rules, no model. */
export function starterItems(config: PlannerConfig): SelectedItem[] {
  const ctx = planContext(config)
  const template = TEMPLATE_BY_ID.get(config.templateId)
  const picked = new Map<string, number>()
  for (const e of CATALOGUE) {
    const wanted =
      (e.essential && config.essentials.includes(e.essential)) ||
      (e.tier === "essential" && config.services.includes(e.category)) ||
      template?.extraItemIds?.includes(e.id)
    if (wanted && (config.services.includes(e.category) || e.essential)) picked.set(e.id, e.qty(ctx))
  }
  return [...picked].map(([id, quantity]) => ({ id, quantity }))
}
