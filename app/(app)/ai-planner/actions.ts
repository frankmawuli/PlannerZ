"use server"

import { z } from "zod"

import { auth } from "@/lib/auth"
import { saveCheckedOutPlan } from "@/modules/my-events/service"
import { generatePlans } from "@/modules/planner/agent"
import { CATEGORIES } from "@/modules/planner/types"
import type { GenerationResult } from "@/modules/planner/types"

const ESSENTIAL_KEYS = ["food", "drinks", "cake", "seating", "cleanup", "security", "transport"] as const

const inputSchema = z.object({
  config: z.object({
    templateId: z.string(),
    name: z.string().trim().min(1).max(255),
    eventType: z.string().trim().min(1).max(100),
    date: z.string().date(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    durationMin: z.number().int().min(60).max(7 * 24 * 60),
    guests: z.number().int().min(1).max(100000),
    budget: z.number().positive().max(1_000_000_000),
    currency: z.string().length(3),
    location: z.string().trim().min(1).max(255),
    services: z.array(z.enum(CATEGORIES)).min(1),
    essentials: z.array(z.enum(ESSENTIAL_KEYS)),
    notes: z.string().max(4000),
  }),
  selected: z.array(z.object({ id: z.string(), quantity: z.number().int().min(1).max(10000) })).max(100),
})

export async function generatePlansAction(raw: unknown): Promise<{ ok: true; result: GenerationResult } | { ok: false; error: string }> {
  const parsed = inputSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: "Some party details look off. Go back and check them." }
  // DEV MOCK: pretend the agent is thinking.
  await new Promise((r) => setTimeout(r, 900))
  return { ok: true, result: generatePlans(parsed.data.config, parsed.data.selected) }
}

export async function confirmPlanAction(raw: unknown): Promise<{ ok: true; reference: string; planId: string } | { ok: false; error: string }> {
  const parsed = inputSchema.extend({ planId: z.enum(["lean", "recommended"]) }).safeParse(raw)
  if (!parsed.success) return { ok: false, error: "Some party details look off. Go back and check them." }
  const session = await auth()
  if (!session?.user?.id) return { ok: false, error: "Please sign in again to confirm your plan." }
  // Prices are recomputed here from the catalogue; nothing about money is trusted from the browser.
  const { plans } = generatePlans(parsed.data.config, parsed.data.selected)
  const party = plans.find((p) => p.id === parsed.data.planId)
  if (!party) return { ok: false, error: "That plan is no longer available." }
  const saved = await saveCheckedOutPlan(session.user.id, parsed.data.config, party)
  return { ok: true, reference: saved.reference, planId: saved.planId }
}
