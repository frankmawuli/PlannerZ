"use server"

import { z } from "zod"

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

export async function confirmPlanAction(planId: "lean" | "recommended"): Promise<{ reference: string }> {
  // DEV MOCK: the real version persists the event and plan (see modules/events/service.ts) and opens checkout.
  await new Promise((r) => setTimeout(r, 700))
  return { reference: `PP-${planId === "lean" ? "L" : "R"}${Math.random().toString(36).slice(2, 7).toUpperCase()}` }
}
