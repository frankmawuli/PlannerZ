import { CATALOGUE, CATALOGUE_BY_ID } from "./catalogue"
import { TEMPLATE_BY_ID } from "./templates"
import {
  CATEGORIES,
  CATEGORY_META,
  type CatalogueEntry,
  type GenerationResult,
  type PartyPlan,
  type PlanContext,
  type PlanLine,
  type PlannerConfig,
  type SelectedItem,
  type ToolCall,
} from "./types"

/**
 * DEV MOCK of the planning agent. It follows the same shape as the real one
 * (search_catalogue -> price -> validate budget -> build schedule) but is deterministic
 * and needs no database, queue or model key.
 * To go live: replace generatePlans() with a call into modules/ai-planner (two runs: lean + recommended).
 */
export const PLANNER_USE_MOCKS = true

const ctxOf = (c: PlannerConfig): PlanContext => ({
  guests: c.guests,
  durationMin: c.durationMin,
  budget: c.budget,
  eventType: c.eventType,
})

const line = (e: CatalogueEntry, quantity: number, source: PlanLine["source"], reason = e.reason): PlanLine => ({
  id: e.id,
  name: e.name,
  kind: e.kind,
  category: e.category,
  unitPrice: e.unitPrice,
  unitLabel: e.unitLabel,
  quantity,
  lineTotal: e.unitPrice * quantity,
  source,
  reason,
})

const sum = (lines: PlanLine[]) => lines.reduce((s, l) => s + l.lineTotal, 0)

/** Items a customer would reasonably start with: template extras plus the essentials and services they ticked. */
export function starterItems(config: PlannerConfig): SelectedItem[] {
  const ctx = ctxOf(config)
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

export type Suggestion = { id: string; quantity: number; reason: string; kind: "add" | "fix" }

/** DEV MOCK of the "AI assistance" in step 3: spots gaps and wrong quantities. */
export function suggestAdditions(config: PlannerConfig, current: SelectedItem[]): Suggestion[] {
  const ctx = ctxOf(config)
  const have = new Map(current.map((i) => [i.id, i.quantity]))
  const out: Suggestion[] = []

  for (const e of CATALOGUE) {
    const qty = have.get(e.id)
    const recommended = e.qty(ctx)
    if (qty !== undefined && recommended > 1 && qty < recommended && (e.id === "chairs" || e.id === "tables" || e.id === "catering" || e.id === "soft-drinks")) {
      out.push({ id: e.id, quantity: recommended, kind: "fix", reason: `You have ${config.guests} guests, so ${recommended} ${e.name.toLowerCase()} is safer than ${qty}.` })
    }
  }
  for (const e of CATALOGUE) {
    if (have.has(e.id)) continue
    if (e.essential && config.essentials.includes(e.essential)) {
      out.push({ id: e.id, quantity: e.qty(ctx), kind: "add", reason: `You marked ${e.essential} as essential. ${e.reason}.` })
    } else if (e.tier === "nice" && config.services.includes(e.category)) {
      out.push({ id: e.id, quantity: e.qty(ctx), kind: "add", reason: e.reason })
    }
  }
  if (config.eventType.includes("kids")) {
    const k = CATALOGUE_BY_ID.get("kids-entertainer")!
    if (!have.has(k.id) && !out.some((s) => s.id === k.id)) out.unshift({ id: k.id, quantity: 1, kind: "add", reason: k.reason })
  }
  return out.slice(0, 5)
}

function buildSchedule(config: PlannerConfig, full: boolean, hasCake: boolean) {
  const [h, m] = (config.startTime || "12:00").split(":").map(Number)
  const start = h * 60 + m
  const end = Math.min(start + config.durationMin, 23 * 60 + 59)
  const total = end - start
  const fmt = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`
  const at = (p: number) => Math.round((start + total * p) / 5) * 5

  const blocks: [string, number][] = full
    ? [["Guest arrival and welcome drinks", 0.1], ["Opening words and toasts", 0.1], ["Food and drinks", 0.25], ["Music, games and dancing", 0.3], ...(hasCake ? ([["Cake moment", 0.1]] as [string, number][]) : []), ["Group photos", 0.05], ["Farewell", 0.05]]
    : [["Guest arrival", 0.1], ["Food and drinks", 0.35], ["Music and dancing", 0.45], ["Farewell", 0.1]]

  const weights = blocks.map(([, w]) => w)
  const sumW = weights.reduce((a, b) => a + b, 0) || 1
  let p = 0
  return blocks.map(([title, w], i) => {
    const s = at(p)
    p += w / sumW
    const e = i === blocks.length - 1 ? end : at(p)
    return { title, start: fmt(s), end: fmt(Math.max(e, s + 5)) }
  }).filter((a) => a.start < a.end)
}

function finish(
  id: PartyPlan["id"],
  config: PlannerConfig,
  lines: PlanLine[],
  omitted: PartyPlan["omitted"],
  copy: { title: string; tagline: string },
): PartyPlan {
  const total = sum(lines)
  const variance = Math.round((total - config.budget) * 100) / 100
  const allocations = CATEGORIES.map((category) => ({
    category,
    amount: sum(lines.filter((l) => l.category === category)),
  }))
  const agentAdds = lines.filter((l) => l.source === "agent").length
  const highlights =
    id === "lean"
      ? [`Covers every essential you picked`, `Leaves ${money(Math.max(0, config.budget - total), config.currency)} of breathing room`, omitted.length ? `${omitted.length} extras left out to save money` : `Nothing extra, nothing wasted`]
      : [`${agentAdds} thoughtful extras added by the agent`, `Richer entertainment and decor`, variance <= 0 ? `Still ${money(-variance, config.currency)} under budget` : `Runs ${money(variance, config.currency)} over budget`]
  return {
    id,
    ...copy,
    summary:
      id === "lean"
        ? `A no-frills ${config.eventType} for ${config.guests} guests that keeps to the essentials and protects your budget.`
        : `A fuller ${config.eventType} for ${config.guests} guests with the extras that guests remember, balanced against your budget.`,
    items: lines,
    allocations,
    activities: buildSchedule(config, id === "recommended", lines.some((l) => l.id === "cake")),
    total,
    budget: config.budget,
    variance,
    withinBudget: variance <= 0,
    percentUsed: config.budget > 0 ? (total / config.budget) * 100 : 0,
    highlights,
    omitted,
  }
}

const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(n)

export function generatePlans(config: PlannerConfig, selected: SelectedItem[]): GenerationResult {
  const ctx = ctxOf(config)
  const trace: ToolCall[] = []
  const customer = new Map(selected.map((s) => [s.id, s.quantity]))

  const searchable = (e: CatalogueEntry) => config.services.includes(e.category) || !!(e.essential && config.essentials.includes(e.essential))
  for (const category of CATEGORIES.filter((c) => config.services.includes(c))) {
    const hits = CATALOGUE.filter((e) => e.category === category)
    trace.push({ tool: "search_catalogue", input: `category: "${category}"`, result: `${hits.length} items found (${CATEGORY_META[category].label})` })
  }

  // Baseline: the customer's own picks, never silently removed from Recommended.
  const base = new Map<string, PlanLine>()
  for (const [id, quantity] of customer) {
    const e = CATALOGUE_BY_ID.get(id)
    if (e) base.set(id, line(e, quantity, "customer"))
  }
  trace.push({ tool: "load_customer_selection", input: `${customer.size} items`, result: `Baseline ${money(sum([...base.values()]), config.currency)}` })

  const mustHave = CATALOGUE.filter(
    (e) => (e.essential && config.essentials.includes(e.essential)) || (e.tier === "essential" && config.services.includes(e.category)),
  )
  const nice = CATALOGUE.filter((e) => e.tier === "nice" && config.services.includes(e.category))
  const premium = CATALOGUE.filter((e) => e.tier === "premium" && config.services.includes(e.category)).sort((a, b) => a.unitPrice - b.unitPrice)

  const withAgent = (start: Map<string, PlanLine>, entries: CatalogueEntry[]) => {
    const m = new Map(start)
    for (const e of entries) if (!m.has(e.id) && searchable(e)) m.set(e.id, line(e, e.qty(ctx), "agent"))
    return m
  }

  // Recommended: baseline + must-haves + nice-to-haves, then premium extras while there is headroom.
  const rec = withAgent(withAgent(base, mustHave), nice)
  const recTrace = (n: number) => trace.push({ tool: "price_plan", input: `recommended (${n} items)`, result: `Subtotal ${money(sum([...rec.values()]), config.currency)}` })
  recTrace(rec.size)
  for (const e of premium) {
    if (rec.has(e.id)) continue
    if (sum([...rec.values()]) + e.unitPrice * e.qty(ctx) <= config.budget * 0.97) rec.set(e.id, line(e, e.qty(ctx), "agent"))
  }
  // Over budget? Shed agent-added extras (premium first, then priciest nice-to-have).
  const rank = (l: PlanLine) => ({ premium: 0, nice: 1, essential: 2 })[CATALOGUE_BY_ID.get(l.id)!.tier]
  const sheddable = () => [...rec.values()].filter((l) => l.source === "agent" && rank(l) < 2).sort((a, b) => rank(a) - rank(b) || b.lineTotal - a.lineTotal)
  while (sum([...rec.values()]) > config.budget && sheddable().length) rec.delete(sheddable()[0].id)
  trace.push({ tool: "validate_budget", input: `recommended vs ${money(config.budget, config.currency)}`, result: sum([...rec.values()]) <= config.budget ? "Within budget" : "Over budget, essentials only" })

  // Lean: baseline + must-haves, trimmed to ~80% of budget by dropping extras (agent first, then the customer's non-essentials).
  const lean = withAgent(base, mustHave)
  const omitted: PartyPlan["omitted"] = []
  const target = config.budget * 0.8
  const leanDroppable = () =>
    [...lean.values()]
      .filter((l) => rank(l) < 2 && !(CATALOGUE_BY_ID.get(l.id)!.essential && config.essentials.includes(CATALOGUE_BY_ID.get(l.id)!.essential!)))
      .sort((a, b) => rank(a) - rank(b) || Number(b.source === "customer") - Number(a.source === "customer") || b.lineTotal - a.lineTotal)
  while (sum([...lean.values()]) > target && leanDroppable().length) {
    const drop = leanDroppable()[0]
    lean.delete(drop.id)
    if (drop.source === "customer") omitted.push({ name: drop.name, saves: drop.lineTotal })
  }
  trace.push({ tool: "validate_budget", input: `lean vs ${money(config.budget, config.currency)}`, result: sum([...lean.values()]) <= config.budget ? "Within budget" : "Over budget, essentials only" })
  trace.push({ tool: "build_schedule", input: `${config.startTime || "12:00"} for ${Math.round(config.durationMin / 60)}h`, result: "2 schedules created" })

  const order = (m: Map<string, PlanLine>) => [...m.values()].sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category))
  const plans: [PartyPlan, PartyPlan] = [
    finish("lean", config, order(lean), omitted, { title: "Lean plan", tagline: "Essentials only, easy on the budget" }),
    finish("recommended", config, order(rec), [], { title: "Recommended plan", tagline: "The best-value full experience" }),
  ]
  return { plans, trace, mock: PLANNER_USE_MOCKS }
}
