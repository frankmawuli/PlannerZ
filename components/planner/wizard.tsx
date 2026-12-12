"use client"

import { ArrowLeft, ArrowRight, PartyPopper, RotateCcw } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { Balloon, Gift, Star } from "@/components/landing/art"
import { starterItems } from "@/modules/planner/starter"
import { TEMPLATE_BY_ID, type PartyTemplate } from "@/modules/planner/templates"
import type { PartyPlan, PlannerConfig, SelectedItem, ToolCall } from "@/modules/planner/types"
import { StepCompare, type Phase } from "./step-compare"
import { StepDetails, validateDetails, type DetailErrors } from "./step-details"
import { StepItems } from "./step-items"
import { StepReview } from "./step-review"
import { StepTemplate } from "./step-template"
import { Stepper } from "./stepper"
import { money } from "./ui"

const defaultDate = () => {
  const d = new Date()
  d.setDate(d.getDate() + 21)
  return d.toISOString().slice(0, 10)
}

function configFor(t: PartyTemplate, prev?: PlannerConfig): PlannerConfig {
  return {
    templateId: t.id,
    name: prev?.name ?? "",
    eventType: t.eventType,
    date: prev?.date ?? defaultDate(),
    startTime: prev?.startTime ?? "14:00",
    durationMin: t.durationMin,
    guests: t.guests,
    budget: t.budget,
    currency: "GHS",
    location: prev?.location ?? "",
    services: t.services,
    essentials: t.essentials,
    notes: prev?.notes ?? "",
  }
}

const seedKeyOf = (c: PlannerConfig) => JSON.stringify([c.templateId, c.services, c.essentials, c.guests, c.durationMin])
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const POLL_MS = 1500
const MAX_POLLS = Math.ceil((4 * 60 * 1000) / POLL_MS)

type GenResult = { plans: [PartyPlan, PartyPlan]; trace: ToolCall[]; eventId: string }
type RunView = { variant: "lean" | "recommended"; status: "queued" | "generating" | "completed" | "failed"; errorMessage: string | null; trace: ToolCall[]; plan: PartyPlan | null }

async function readJson(res: Response) {
  return res.json().catch(() => ({}))
}

export function PlannerWizard() {
  const topRef = React.useRef<HTMLDivElement>(null)
  const runRef = React.useRef(0)

  const [step, setStep] = React.useState(0)
  const [reached, setReached] = React.useState(0)
  const [dir, setDir] = React.useState(1)

  const [config, setConfig] = React.useState<PlannerConfig>(() => configFor(TEMPLATE_BY_ID.get("birthday")!))
  const [picked, setPicked] = React.useState(false)
  const [items, setItems] = React.useState<SelectedItem[]>([])
  const [seedKey, setSeedKey] = React.useState("")
  const [showErrors, setShowErrors] = React.useState(false)
  const [itemsNote, setItemsNote] = React.useState("")

  const [phase, setPhase] = React.useState<Phase>("running")
  const [result, setResult] = React.useState<GenResult | null>(null)
  const draftEventRef = React.useRef<string | null>(null)
  const [trace, setTrace] = React.useState<ToolCall[]>([])
  const [genError, setGenError] = React.useState<string>()
  const [generatedKey, setGeneratedKey] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<PartyPlan["id"] | null>(null)

  const [agreed, setAgreed] = React.useState(false)
  const [confirming, setConfirming] = React.useState(false)
  const [reference, setReference] = React.useState<string | null>(null)
  const [savedPlanId, setSavedPlanId] = React.useState<string | null>(null)
  const [confirmError, setConfirmError] = React.useState<string | null>(null)
  const [paying, setPaying] = React.useState(false)

  const errors: DetailErrors = showErrors ? validateDetails(config) : {}
  const inputsKey = JSON.stringify([config, items])
  const plan = result?.plans.find((p) => p.id === selectedId) ?? null

  const go = (to: number) => {
    setDir(to >= step ? 1 : -1)
    setStep(to)
    setReached((r) => Math.max(r, to))
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }))
  }

  const pickTemplate = (id: string) => {
    const t = TEMPLATE_BY_ID.get(id)!
    const next = configFor(t, picked ? config : undefined)
    setConfig(next)
    setItems(starterItems(next))
    setSeedKey(seedKeyOf(next))
    setPicked(true)
    setResult(null)
    setSelectedId(null)
  }

  const generate = async (cfg: PlannerConfig, sel: SelectedItem[], key: string) => {
    const run = ++runRef.current
    setPhase("running")
    setResult(null)
    setTrace([])
    setSelectedId(null)
    setGenError(undefined)
    const fail = (msg: string) => {
      if (run !== runRef.current) return
      setGenError(msg)
      setPhase("error")
    }
    try {
      const start = await fetch("/api/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: crypto.randomUUID(), replaceEventId: draftEventRef.current ?? undefined, config: cfg, selected: sel }),
      })
      const started = await readJson(start)
      if (run !== runRef.current) return
      if (!start.ok) return fail(started.error ?? "We couldn't start the planning agent. Please try again.")
      const eventId = started.eventId as string
      draftEventRef.current = eventId

      for (let attempt = 0; attempt < MAX_POLLS; attempt++) {
        const res = await fetch(`/api/planner/generate/${eventId}`, { cache: "no-store" })
        const body = await readJson(res)
        if (run !== runRef.current) return
        if (!res.ok) return fail(body.error ?? "We lost track of your plans. Please try again.")
        const runs = body.runs as RunView[]
        setTrace(runs.flatMap((r) => r.trace.map((t) => ({ ...t, tool: `${r.variant}: ${t.tool}` }))))
        if (body.status === "failed") return fail(runs.find((r) => r.errorMessage)?.errorMessage ?? "The planning agent could not finish your plans.")
        if (body.status === "completed") {
          const lean = runs.find((r) => r.variant === "lean")?.plan
          const rec = runs.find((r) => r.variant === "recommended")?.plan
          if (!lean || !rec) return fail("The agent returned an incomplete result. Please try again.")
          setResult({ plans: [lean, rec], trace: runs.flatMap((r) => r.trace.map((t) => ({ ...t, tool: `${r.variant}: ${t.tool}` }))), eventId })
          setGeneratedKey(key)
          setPhase("done")
          return
        }
        await wait(POLL_MS)
      }
      fail("Planning is taking longer than expected. Please try again.")
    } catch {
      fail("We couldn't reach the planning agent. Please try again.")
    }
  }

  const canContinue = () => {
    if (step === 0) return picked
    if (step === 1) return true
    if (step === 2) return items.length > 0
    if (step === 3) return phase === "done" && !!selectedId
    return agreed && !!plan
  }

  const hint =
    step === 0 && !picked ? "Choose a template to continue"
    : step === 2 && items.length === 0 ? "Add at least one item"
    : step === 3 && phase === "running" ? "The agent is working…"
    : step === 3 && phase === "done" && !selectedId ? "Choose a plan to continue"
    : step === 4 && !agreed ? "Tick the box to confirm"
    : ""

  const next = async () => {
    if (!canContinue()) return
    if (step === 1) {
      if (Object.keys(validateDetails(config)).length) {
        setShowErrors(true)
        return
      }
      const key = seedKeyOf(config)
      if (key !== seedKey) {
        setItems(starterItems(config))
        setSeedKey(key)
        setItemsNote("We refreshed your item list to match your new details.")
      } else setItemsNote("")
      go(2)
      return
    }
    if (step === 2) {
      go(3)
      if (generatedKey !== inputsKey || !result) void generate(config, items, inputsKey)
      return
    }
    if (step === 4 && plan) {
      setConfirming(true)
      try {
        const res = await fetch(`/api/plans/${plan.planId}/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chosen: plan.id }) })
        const body = await readJson(res)
        if (!res.ok) throw new Error(body.error ?? "We couldn't confirm your plan. Please try again.")
        setConfirmError(null)
        setReference(body.plan.reference)
        setSavedPlanId(body.plan.id)
        draftEventRef.current = null
      } catch (e) {
        setConfirmError(e instanceof Error ? e.message : "We couldn't confirm your plan. Please try again.")
        setConfirming(false)
        return
      }
      setConfirming(false)
      requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }))
      return
    }
    go(step + 1)
  }

  const reset = () => {
    runRef.current++
    setStep(0); setReached(0); setPicked(false); setItems([]); setResult(null); setSelectedId(null)
    setAgreed(false); setReference(null); setSavedPlanId(null); setConfirmError(null); setPaying(false); setShowErrors(false); setGeneratedKey("")
    setConfig(configFor(TEMPLATE_BY_ID.get("birthday")!))
  }

  const pay = async () => {
    if (!savedPlanId) return
    setPaying(true)
    setConfirmError(null)
    try {
      const res = await fetch("/api/payments/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planId: savedPlanId }) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "Could not start payment")
      window.location.href = json.authorizationUrl
    } catch (e) {
      setConfirmError(e instanceof Error ? e.message : "Could not start payment")
      setPaying(false)
    }
  }

  if (reference && plan) {
    return (
      <div ref={topRef} className="step-in toon-card relative mx-auto mt-10 max-w-2xl overflow-hidden bg-white p-8 text-center sm:p-12">
        <Balloon color="#FF4D6D" className="bob absolute top-4 left-6 hidden w-12 sm:block" style={{ ["--t" as string]: "5s" }} />
        <Balloon color="#7B61FF" className="bob absolute top-8 right-8 hidden w-12 sm:block" style={{ ["--t" as string]: "6s" }} />
        <Star className="bob absolute bottom-6 left-10 size-9" style={{ ["--t" as string]: "4s" }} />
        <Gift className="bob mx-auto w-20" style={{ ["--t" as string]: "4.5s" }} />
        <h2 className="mt-4 font-display text-4xl font-bold">Plan confirmed!</h2>
        <p className="mx-auto mt-2 max-w-md text-plum/75">
          {config.name} is locked in with the {plan.title.toLowerCase()}: {plan.items.length} items, {money(plan.total, config.currency)}.
        </p>
        <p className="mt-4 inline-block rounded-full border-2 border-plum bg-sun px-4 py-1.5 font-mono text-sm font-bold">{reference}</p>
        {confirmError && <p role="alert" className="mt-4 text-sm font-semibold text-coral">{confirmError}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <button type="button" disabled={paying || !savedPlanId} onClick={pay} className="toon-btn bg-coral">{paying ? "Redirecting to Paystack…" : <>Pay with Paystack <ArrowRight className="size-5" aria-hidden /></>}</button>
          <Link href="/dashboard" className="toon-btn bg-white">Back to dashboard</Link>
        </div>
        <button type="button" onClick={reset} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-plum/70 underline underline-offset-4">
          <RotateCcw className="size-4" aria-hidden /> Plan another party
        </button>
      </div>
    )
  }

  return (
    <div ref={topRef} className="scroll-mt-4">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="pop-in flex items-center gap-2 text-sm font-semibold text-plum/70">AI Planner</p>
          <h1 className="pop-in font-display text-4xl font-bold sm:text-5xl" style={{ ["--d" as string]: "40ms" }}>Plan your party</h1>
        </div>
      </div>

      <Stepper step={step} reached={reached} onGo={go} />

      <div key={step} className="step-in mt-8" style={{ ["--dx" as string]: dir }}>
        {step === 0 && <StepTemplate value={picked ? config.templateId : ""} onSelect={pickTemplate} />}
        {step === 1 && <StepDetails config={config} errors={errors} onChange={(p) => setConfig((c) => ({ ...c, ...p }))} />}
        {step === 2 && (
          <>
            {itemsNote && <p className="mb-5 rounded-2xl border-2 border-plum bg-sun px-4 py-2.5 text-sm font-semibold" role="status">{itemsNote}</p>}
            <StepItems config={config} items={items} onChange={setItems} />
          </>
        )}
        {step === 3 && (
          <StepCompare
            phase={phase}
            shown={result ? result.trace : trace}
            plans={result?.plans ?? null}
            selectedId={selectedId}
            guests={config.guests}
            currency={config.currency}
            error={genError}
            onSelect={setSelectedId}
            onRetry={() => void generate(config, items, inputsKey)}
          />
        )}
        {step === 4 && plan && <StepReview config={config} plan={plan} agreed={agreed} onAgree={setAgreed} />}
        {step === 4 && confirmError && <p role="alert" className="mt-4 text-sm font-semibold text-coral">{confirmError}</p>}
      </div>

      <div className="sticky bottom-0 z-20 mt-10 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t-[2.5px] border-plum bg-cream/95 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className="toon-btn bg-white disabled:invisible">
          <ArrowLeft className="size-5" aria-hidden /> Back
        </button>
        <div className="flex items-center gap-4">
          {hint && <p className="hidden text-sm font-semibold text-plum/65 sm:block" aria-live="polite">{hint}</p>}
          <button type="button" onClick={next} aria-disabled={!canContinue() || confirming} className={`toon-btn bg-coral ${!canContinue() || confirming ? "opacity-50" : ""}`}>
            {step === 2 ? "Generate plans" : step === 3 ? "Review plan" : step === 4 ? (confirming ? "Confirming…" : "Confirm and checkout") : "Continue"}
            {step === 4 ? <PartyPopper className="size-5" aria-hidden /> : <ArrowRight className="size-5" aria-hidden />}
          </button>
        </div>
      </div>
    </div>
  )
}
