"use client"

import { CalendarDays, Clock, MapPin, Search, Sparkles, Users, X } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { money } from "@/components/planner/ui"
import { CATEGORY_META, CATEGORIES } from "@/modules/planner/types"
import type { SavedPlan } from "@/modules/my-events/types"

const EASE = "ease-[cubic-bezier(0.23,1,0.32,1)]"
const FILTERS = ["all", "upcoming", "past"] as const
type Filter = (typeof FILTERS)[number]

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
const dateLabel = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
const shortDate = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })

export function MyEvents({ plans }: { plans: SavedPlan[] }) {
  const [today] = React.useState(todayIso)
  const [filter, setFilter] = React.useState<Filter>("all")
  const [query, setQuery] = React.useState("")
  const [view, setView] = React.useState<{ id: string | null; open: boolean }>({ id: null, open: false })

  const isPast = (p: SavedPlan) => p.date < today
  const count = (f: Filter) => (f === "all" ? plans.length : plans.filter((p) => (f === "past" ? isPast(p) : !isPast(p))).length)
  const q = query.trim().toLowerCase()
  const shown = plans
    .filter((p) => (filter === "all" ? true : filter === "past" ? isPast(p) : !isPast(p)))
    .filter((p) => !q || `${p.name} ${p.eventType} ${p.location} ${p.reference}`.toLowerCase().includes(q))
    .sort((a, b) => b.checkedOutAt.localeCompare(a.checkedOutAt))

  const totalSpent = plans.reduce((n, p) => n + p.plan.total, 0)
  const stats = [
    { label: "Events planned", value: String(plans.length), bg: "bg-white" },
    { label: "Upcoming events", value: String(count("upcoming")), bg: "bg-mint" },
    { label: "Total committed", value: money(totalSpent), bg: "bg-sun" },
  ]

  return (
    <>
      <header className="pop-in flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">My Events</h1>
          <p className="mt-2 max-w-xl text-lg text-plum/75">Every event you&apos;ve planned and checked out, ready to revisit or plan again.</p>
        </div>
        <Link href="/ai-planner" className="toon-btn flex items-center gap-1.5 bg-coral !px-4 !py-2 text-sm"><Sparkles className="size-4" aria-hidden />New plan</Link>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map((s, i) => (
          <div key={s.label} className={`toon-card pop-in ${s.bg} p-5`} style={{ ["--d" as string]: `${60 + i * 50}ms` }}>
            <p className="text-sm font-semibold text-plum/70">{s.label}</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="hist-h" className="pop-in mt-10" style={{ ["--d" as string]: "220ms" }}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="hist-h" className="font-display text-2xl font-bold">Event history</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <span className="sr-only">Search events</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-plum/50" aria-hidden />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search events" className="toon-input !py-1.5 !pl-9 text-sm" />
            </label>
            <div role="group" aria-label="Filter events" className="flex gap-2">
              {FILTERS.map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-full border-2 border-plum px-3.5 py-1.5 text-sm font-semibold capitalize transition-[transform,background-color,color] duration-150 ${EASE} active:scale-[0.97] ${filter === f ? "bg-plum text-cream" : "bg-white"}`}>
                  {f} <span className="tabular-nums opacity-70">{count(f)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="toon-card mt-4 bg-white p-8 text-center font-medium text-plum/70">
            {plans.length === 0 ? "No events yet. Build one with the AI Planner." : "No events match that."}
          </p>
        ) : (
          <ul className="mt-4 grid items-start gap-4 lg:grid-cols-2">
            {shown.map((p) => (
              <PlanCard key={p.id} p={p} past={isPast(p)} onOpen={() => setView({ id: p.id, open: true })} />
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs font-medium text-plum/55">Dev mode: sample events generated by the mock planner.</p>
      </section>

      <PlanDialog p={plans.find((x) => x.id === view.id) ?? null} open={view.open} onClose={() => setView((v) => ({ ...v, open: false }))} />
    </>
  )
}

function PlanCard({ p, past, onOpen }: { p: SavedPlan; past: boolean; onOpen: () => void }) {
  return (
    <li className="toon-card overflow-hidden bg-white p-0">
      <div className="flex items-start gap-4 p-5">
        <span className="mt-1 size-12 shrink-0 rounded-2xl border-[2.5px] border-plum" style={{ background: p.color }} aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-display text-xl font-bold">{p.name}</h3>
            <span className={`rounded-full border-2 border-plum px-2.5 py-0.5 text-xs font-bold ${past ? "bg-white" : "bg-mint"}`}>{past ? "Completed" : "Upcoming"}</span>
          </div>
          <p className="mt-0.5 text-sm font-medium capitalize text-plum/65">{p.eventType} · {p.plan.title} plan</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-plum/75">
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />{dateLabel(p.date)}</span>
            <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{p.location}</span>
            <span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden />{p.guests} guests</span>
          </p>
        </div>
        <p className="font-display text-2xl font-bold tabular-nums">{money(p.plan.total, p.currency)}</p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t-2 border-plum/12 bg-cream px-5 py-3">
        <p className="text-xs font-medium text-plum/60">Checked out {shortDate(p.checkedOutAt)} · <span className="font-mono">{p.reference}</span></p>
        <button type="button" onClick={onOpen} aria-haspopup="dialog" className={`rounded-xl border-2 border-plum bg-white px-3 py-1.5 text-sm font-bold transition-transform duration-150 ${EASE} active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sun`}>
          View plan
        </button>
      </div>
    </li>
  )
}

function PlanDialog({ p, open, onClose }: { p: SavedPlan | null; open: boolean; onClose: () => void }) {
  const ref = React.useRef<HTMLDialogElement>(null)
  React.useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const byCat = p ? CATEGORIES.map((c) => ({ c, lines: p.plan.items.filter((i) => i.category === c) })).filter((g) => g.lines.length) : []
  return (
    <dialog ref={ref} className="toon-dialog !w-[min(44rem,calc(100vw-2rem))]" aria-labelledby="plan-title" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      {p && (
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="plan-title" className="font-display text-3xl leading-tight font-bold">{p.name}</h2>
              <p className="mt-1 text-sm font-medium capitalize text-plum/70">{p.eventType} · {p.plan.title} plan · {dateLabel(p.date)}</p>
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm font-medium text-plum/70">
                <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{p.location}</span>
                <span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden />{p.guests} guests</span>
                <span className="font-mono">{p.reference}</span>
              </p>
            </div>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className={`grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-150 ${EASE} active:scale-90 hover:bg-plum/10`}><X className="size-6" aria-hidden /></button>
          </div>

          <p className="mt-4 text-sm font-medium text-plum/80">{p.plan.summary}</p>

          <div className="mt-5 space-y-5">
            {byCat.map(({ c, lines }) => (
              <div key={c}>
                <p className="flex items-center gap-2 text-sm font-bold"><span className="size-3 rounded-full border-2 border-plum" style={{ background: CATEGORY_META[c].color }} aria-hidden />{CATEGORY_META[c].label}</p>
                <ul className="mt-2 divide-y divide-plum/10 text-sm">
                  {lines.map((l) => (
                    <li key={l.id} className="flex justify-between gap-3 py-1.5">
                      <span className="min-w-0 truncate">{l.name} <span className="text-plum/55">× {l.quantity}</span></span>
                      <span className="font-semibold tabular-nums">{money(l.lineTotal, p.currency)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {p.plan.activities.length > 0 && (
              <div>
                <p className="flex items-center gap-2 text-sm font-bold"><Clock className="size-4" aria-hidden />Run of show</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {p.plan.activities.map((a) => (
                    <li key={a.title + a.start} className="flex gap-3"><span className="w-24 shrink-0 font-mono text-plum/60">{a.start}–{a.end}</span>{a.title}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-plum/12 pt-4">
            <div className="text-sm font-semibold">
              <p>Budget {money(p.plan.budget, p.currency)}</p>
              <p className="text-plum/70">{money(Math.abs(p.plan.variance), p.currency)} {p.plan.withinBudget ? "under" : "over"} budget</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-plum/60">Total</p>
              <p className="font-display text-3xl font-bold tabular-nums">{money(p.plan.total, p.currency)}</p>
            </div>
          </div>
          <PayButton p={p} />
          <Link href="/ai-planner" className="toon-btn mt-3 flex w-full bg-sun !py-2.5 !text-base">Plan something similar</Link>
        </div>
      )}
    </dialog>
  )
}

/** Starts a Paystack checkout for the plan; the server decides the amount. */
function PayButton({ p }: { p: SavedPlan }) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  if (p.paid) return <p className="mt-5 rounded-2xl border-2 border-plum bg-mint px-4 py-2.5 text-center font-display font-bold">Paid</p>
  const pay = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/payments/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planId: p.id }) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "Could not start payment")
      window.location.href = json.authorizationUrl
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start payment")
      setBusy(false)
    }
  }
  return (
    <div className="mt-5">
      <button type="button" onClick={pay} disabled={busy} className="toon-btn flex w-full bg-coral !py-2.5 !text-base">{busy ? "Redirecting to Paystack…" : `Pay ${money(p.plan.total, p.currency)} with Paystack`}</button>
      {error && <p role="alert" className="mt-2 text-center text-sm font-semibold text-coral">{error}</p>}
    </div>
  )
}
