"use client"

import { AlertTriangle, Check, Crown, Feather, RotateCw } from "lucide-react"

import { CATEGORIES, CATEGORY_META, type PartyPlan, type ToolCall } from "@/modules/planner/types"
import { money } from "./ui"

export type Phase = "running" | "done" | "error"

export function ToolTrace({ calls, running }: { calls: ToolCall[]; running: boolean }) {
  return (
    <div className="rounded-3xl border-[2.5px] border-plum bg-plum p-5 font-mono text-[13px] leading-relaxed text-cream shadow-[6px_6px_0_#7B61FF]" role="log" aria-label="Agent activity" aria-live="polite">
      <p className="mb-3 flex items-center gap-2 font-sans text-sm font-semibold text-sun">
        <span className={`size-2.5 rounded-full ${running ? "bg-mint" : "bg-sun"}`} />
        {running ? "Planning agent is working…" : "Agent finished"}
      </p>
      <ul className="flex flex-col gap-1.5">
        {calls.map((c, i) => (
          <li key={i} className="line-in break-words">
            <span className="text-mint">{c.tool}</span>
            <span className="text-cream/60">({c.input})</span>
            <span className="text-sun"> → {c.result}</span>
          </li>
        ))}
        {running && <li className="text-cream/60">▍<span className="caret" /></li>}
      </ul>
    </div>
  )
}

function Mix({ plan }: { plan: PartyPlan }) {
  const total = plan.total || 1
  return (
    <div className="flex h-4 overflow-hidden rounded-full border-2 border-plum bg-white" aria-hidden>
      {plan.allocations.filter((a) => a.amount > 0).map((a) => (
        <span key={a.category} style={{ width: `${(a.amount / total) * 100}%`, background: CATEGORY_META[a.category].color }} className="border-r-2 border-plum last:border-r-0" />
      ))}
    </div>
  )
}

function PlanCard({ plan, selected, guests, currency, onSelect, delay }: { plan: PartyPlan; selected: boolean; guests: number; currency: string; onSelect: () => void; delay: number }) {
  const rec = plan.id === "recommended"
  const Icon = rec ? Crown : Feather
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`pop-in toon-card relative flex flex-col gap-4 p-6 text-left transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.99] ${selected ? "-translate-y-1 !shadow-[8px_8px_0_#7B61FF] ring-4 ring-grape/40" : ""}`}
      style={{ background: rec ? "#FFFBF0" : "#fff", ["--d" as string]: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`grid size-12 place-items-center rounded-2xl border-[2.5px] border-plum ${rec ? "bg-sun" : "bg-mint"}`}><Icon className="size-6" aria-hidden /></span>
          <div>
            <h3 className="font-display text-2xl leading-tight font-bold">{plan.title}</h3>
            <p className="text-sm font-medium text-plum/70">{plan.tagline}</p>
          </div>
        </div>
        {rec && <span className="shrink-0 rounded-full border-2 border-plum bg-coral px-3 py-0.5 text-xs font-bold">Best value</span>}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-4xl leading-none font-bold">{money(plan.total, currency)}</p>
          <p className="mt-1 text-sm font-medium text-plum/70">{money(plan.total / Math.max(1, guests), currency)} per guest</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border-2 border-plum px-3 py-1 text-xs font-bold ${plan.withinBudget ? "bg-mint" : "bg-coral"}`}>
          {plan.withinBudget ? <Check className="size-3.5" strokeWidth={3.4} aria-hidden /> : <AlertTriangle className="size-3.5" aria-hidden />}
          {plan.withinBudget ? `${money(-plan.variance, currency)} under` : `${money(plan.variance, currency)} over`}
        </span>
      </div>

      <Mix plan={plan} />

      <ul className="flex flex-col gap-1.5 text-sm font-medium">
        {plan.highlights.map((h) => (
          <li key={h} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-[#05936F]" strokeWidth={3.2} aria-hidden />{h}</li>
        ))}
      </ul>

      <div className="flex gap-2 text-xs font-bold">
        <span className="rounded-full bg-plum/[0.07] px-3 py-1">{plan.items.length} items</span>
        <span className="rounded-full bg-plum/[0.07] px-3 py-1">{plan.activities.length} activities</span>
      </div>

      <span className={`mt-1 inline-flex min-h-11 items-center justify-center rounded-full border-[2.5px] border-plum px-5 font-display text-base font-semibold transition-colors duration-150 ${selected ? "bg-grape text-white" : "bg-white"}`}>
        {selected ? "Selected" : `Choose ${plan.title.toLowerCase()}`}
      </span>
    </button>
  )
}

export function StepCompare({
  phase,
  shown,
  plans,
  selectedId,
  guests,
  currency,
  error,
  onSelect,
  onRetry,
}: {
  phase: Phase
  shown: ToolCall[]
  plans: [PartyPlan, PartyPlan] | null
  selectedId: PartyPlan["id"] | null
  guests: number
  currency: string
  error?: string
  onSelect: (id: PartyPlan["id"]) => void
  onRetry: () => void
}) {
  if (phase === "error") {
    return (
      <div className="toon-card flex flex-col items-center gap-4 bg-white p-10 text-center">
        <AlertTriangle className="size-10 text-coral" aria-hidden />
        <h2 className="font-display text-2xl font-bold">The agent hit a snag</h2>
        <p className="max-w-sm text-plum/75">{error ?? "Something went wrong while building your plans."}</p>
        <button type="button" onClick={onRetry} className="toon-btn bg-coral"><RotateCw className="size-4" aria-hidden /> Try again</button>
      </div>
    )
  }

  return (
    <div>
      <h2 className="font-display text-3xl font-bold">{plans ? "Pick your plan" : "Building your plans"}</h2>
      <p className="mt-1 mb-6 text-plum/70">{plans ? "Two takes on the same party. Compare them and choose one." : "The agent searches the catalogue, prices each option and checks it against your budget."}</p>

      {(phase === "running" || !plans) && <ToolTrace calls={shown} running={phase === "running"} />}

      {plans && (
        <div className="step-in">
          <div role="radiogroup" aria-label="Plan options" className="grid gap-6 md:grid-cols-2">
            {plans.map((p, i) => (
              <PlanCard key={p.id} plan={p} selected={selectedId === p.id} guests={guests} currency={currency} onSelect={() => onSelect(p.id)} delay={i * 70} />
            ))}
          </div>

          <div className="toon-card mt-8 overflow-x-auto bg-white p-2 sm:p-4">
            <table className="w-full min-w-[460px] text-left text-sm">
              <caption className="sr-only">Plan comparison</caption>
              <thead>
                <tr className="border-b-[2.5px] border-plum">
                  <th scope="col" className="px-3 py-2.5 font-display text-base">Compare</th>
                  {plans.map((p) => <th key={p.id} scope="col" className="px-3 py-2.5 text-right font-display text-base">{p.title}</th>)}
                </tr>
              </thead>
              <tbody className="font-medium [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium">
                <Row label="Total" cells={plans.map((p) => money(p.total, currency))} bold />
                <Row label="Budget used" cells={plans.map((p) => `${Math.round(p.percentUsed)}%`)} />
                <Row label="Items" cells={plans.map((p) => String(p.items.length))} />
                <Row label="Activities" cells={plans.map((p) => String(p.activities.length))} />
                {CATEGORIES.map((c) => (
                  <Row key={c} label={CATEGORY_META[c].label} dot={CATEGORY_META[c].color} cells={plans.map((p) => money(p.allocations.find((a) => a.category === c)?.amount ?? 0, currency))} muted />
                ))}
              </tbody>
            </table>
          </div>
          {plans[0].omitted.length > 0 && (
            <p className="mt-4 text-sm font-medium text-plum/70">The lean plan left out: {plans[0].omitted.map((o) => `${o.name} (saves ${money(o.saves, currency)})`).join(", ")}.</p>
          )}
        </div>
      )}
    </div>
  )
}

function Row({ label, cells, bold, muted, dot }: { label: string; cells: string[]; bold?: boolean; muted?: boolean; dot?: string }) {
  return (
    <tr className="border-b border-plum/10 last:border-0">
      <th scope="row" className={`text-left ${muted ? "text-plum/70" : ""}`}>
        <span className="inline-flex items-center gap-2">{dot && <span className="size-3 rounded border border-plum" style={{ background: dot }} />}{label}</span>
      </th>
      {cells.map((c, i) => <td key={i} className={`text-right tabular-nums ${bold ? "font-display text-base font-bold" : ""} ${muted ? "text-plum/70" : ""}`}>{c}</td>)}
    </tr>
  )
}
