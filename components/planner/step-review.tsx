"use client"

import { AlertTriangle, CalendarDays, Check, Clock, MapPin, Users } from "lucide-react"
import * as React from "react"

import { CATEGORIES, CATEGORY_META, type PartyPlan, type PlannerConfig } from "@/modules/planner/types"
import { formatDuration, money } from "./ui"

export function StepReview({
  config,
  plan,
  agreed,
  onAgree,
}: {
  config: PlannerConfig
  plan: PartyPlan
  agreed: boolean
  onAgree: (v: boolean) => void
}) {
  const c = config.currency
  const date = new Date(`${config.date}T00:00:00`).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" })

  return (
    <div>
      <h2 className="font-display text-3xl font-bold">Review and confirm</h2>
      <p className="mt-1 mb-6 text-plum/70">Check everything before checkout. You can still go back and change anything.</p>

      <div className={`flex items-start gap-3 rounded-3xl border-[2.5px] border-plum p-4 ${plan.withinBudget ? "bg-mint" : "bg-coral"}`} role="status">
        {plan.withinBudget ? <Check className="mt-0.5 size-6 shrink-0" strokeWidth={3} aria-hidden /> : <AlertTriangle className="mt-0.5 size-6 shrink-0" aria-hidden />}
        <p className="font-semibold">
          {plan.withinBudget
            ? `Within budget. ${money(-plan.variance, c)} left of your ${money(plan.budget, c)}.`
            : `Over budget by ${money(plan.variance, c)}. Go back to trim items or raise your budget.`}
        </p>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <section className="toon-card bg-white p-5">
            <h3 className="mb-3 font-display text-xl font-bold">{config.name}</h3>
            <ul className="grid gap-2.5 text-sm font-medium sm:grid-cols-2">
              <li className="flex items-center gap-2"><CalendarDays className="size-4 text-grape" aria-hidden />{date}</li>
              <li className="flex items-center gap-2"><Clock className="size-4 text-grape" aria-hidden />{config.startTime} · {formatDuration(config.durationMin)}</li>
              <li className="flex items-center gap-2"><Users className="size-4 text-grape" aria-hidden />{config.guests} guests</li>
              <li className="flex items-center gap-2"><MapPin className="size-4 text-grape" aria-hidden />{config.location}</li>
            </ul>
          </section>

          <section className="toon-card overflow-x-auto bg-white p-2 sm:p-4">
            <table className="w-full min-w-[480px] text-left text-sm">
              <caption className="sr-only">Items in the {plan.title}</caption>
              <thead>
                <tr className="border-b-[2.5px] border-plum">
                  <th scope="col" className="px-3 py-2 font-display text-base">Item</th>
                  <th scope="col" className="px-3 py-2 text-right font-display text-base">Qty</th>
                  <th scope="col" className="px-3 py-2 text-right font-display text-base">Unit</th>
                  <th scope="col" className="px-3 py-2 text-right font-display text-base">Total</th>
                </tr>
              </thead>
              {CATEGORIES.map((cat) => {
                const lines = plan.items.filter((i) => i.category === cat)
                if (!lines.length) return null
                return (
                  <tbody key={cat}>
                    <tr><th colSpan={4} scope="colgroup" className="px-3 pt-4 pb-1 text-left text-xs font-bold tracking-wider text-plum/60 uppercase">
                      <span className="mr-2 inline-block size-2.5 rounded-sm border border-plum align-middle" style={{ background: CATEGORY_META[cat].color }} />{CATEGORY_META[cat].label}
                    </th></tr>
                    {lines.map((l) => (
                      <tr key={l.id} className="border-b border-plum/10 font-medium">
                        <th scope="row" className="px-3 py-2 text-left font-medium">
                          {l.name}
                          <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${l.source === "customer" ? "bg-sun" : "bg-grape/20"}`}>{l.source === "customer" ? "You" : "AI"}</span>
                        </th>
                        <td className="px-3 py-2 text-right tabular-nums">{l.quantity}</td>
                        <td className="px-3 py-2 text-right whitespace-nowrap text-plum/70 tabular-nums">{money(l.unitPrice, c)}</td>
                        <td className="px-3 py-2 text-right font-bold whitespace-nowrap tabular-nums">{money(l.lineTotal, c)}</td>
                      </tr>
                    ))}
                  </tbody>
                )
              })}
            </table>
          </section>

          <section className="toon-card bg-white p-5">
            <h3 className="mb-3 font-display text-xl font-bold">Schedule</h3>
            <ol className="flex flex-col gap-2">
              {plan.activities.map((a) => (
                <li key={a.title + a.start} className="flex items-center gap-3 rounded-2xl border-2 border-plum bg-cream px-3 py-2 text-sm">
                  <span className="shrink-0 rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold tabular-nums">{a.start}–{a.end}</span>
                  <span className="font-medium">{a.title}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="toon-card flex flex-col gap-3 bg-[#FFFBF0] p-5 lg:sticky lg:top-6">
          <h3 className="font-display text-xl font-bold">{plan.title}</h3>
          <dl className="flex flex-col gap-2 text-sm font-medium">
            <Line k="Items" v={`${plan.items.length}`} />
            <Line k="Per guest" v={money(plan.total / Math.max(1, config.guests), c)} />
            <Line k="Your budget" v={money(plan.budget, c)} />
            <Line k={plan.withinBudget ? "Remaining" : "Over by"} v={money(Math.abs(plan.variance), c)} />
          </dl>
          <div className="flex items-baseline justify-between border-t-[2.5px] border-plum pt-3">
            <span className="font-semibold">Estimated total</span>
            <span className="font-display text-3xl font-bold">{money(plan.total, c)}</span>
          </div>
          <label className="mt-1 flex cursor-pointer items-start gap-3 text-sm font-medium">
            <input type="checkbox" checked={agreed} onChange={(e) => onAgree(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#7B61FF]" />
            I&apos;ve reviewed the items, quantities, services and costs.
          </label>
        </aside>
      </div>
    </div>
  )
}

function Line({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><dt className="text-plum/70">{k}</dt><dd className="font-bold tabular-nums">{v}</dd></div>
}
