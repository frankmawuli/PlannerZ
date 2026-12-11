import type { Metadata } from "next"

import { PlannerWizard } from "@/components/planner/wizard"

export const metadata: Metadata = { title: "AI Planner · PartyPlanner" }

export default function AiPlannerPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 pt-8 sm:px-8 lg:pt-10">
      <PlannerWizard />
    </main>
  )
}
