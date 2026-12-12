"use client"

import { Check, Plus, Sparkles, Wand2 } from "lucide-react"
import * as React from "react"

import { CATALOGUE, CATALOGUE_BY_ID } from "@/modules/planner/catalogue"
import { planContext } from "@/modules/planner/starter"
import type { Suggestion } from "@/modules/planner/suggest"
import { CATEGORIES, CATEGORY_META, type PlannerConfig, type SelectedItem } from "@/modules/planner/types"
import { BudgetMeter, QtyStepper, money } from "./ui"

export function itemsTotal(items: SelectedItem[]) {
  return items.reduce((s, i) => s + (CATALOGUE_BY_ID.get(i.id)?.unitPrice ?? 0) * i.quantity, 0)
}

export function StepItems({
  config,
  items,
  onChange,
}: {
  config: PlannerConfig
  items: SelectedItem[]
  onChange: (items: SelectedItem[]) => void
}) {
  const qtyOf = (id: string) => items.find((i) => i.id === id)?.quantity ?? 0
  const setQty = (id: string, quantity: number) =>
    onChange(quantity <= 0 ? items.filter((i) => i.id !== id) : items.some((i) => i.id === id) ? items.map((i) => (i.id === id ? { ...i, quantity } : i)) : [...items, { id, quantity }])

  const [suggestions, setSuggestions] = React.useState<Suggestion[] | null>(null)
  const [thinking, setThinking] = React.useState(false)

  const [suggestError, setSuggestError] = React.useState<string | null>(null)

  const ask = async () => {
    setThinking(true)
    setSuggestError(null)
    try {
      const res = await fetch("/api/planner/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config, selected: items }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "The assistant is unavailable right now.")
      setSuggestions((json.suggestions as Suggestion[]).filter((s) => CATALOGUE_BY_ID.has(s.id)))
    } catch (e) {
      setSuggestError(e instanceof Error ? e.message : "The assistant is unavailable right now.")
    } finally {
      setThinking(false)
    }
  }
  const apply = (s: Suggestion) => {
    setQty(s.id, s.quantity)
    setSuggestions((list) => list?.filter((x) => x.id !== s.id) ?? null)
  }

  const total = itemsTotal(items)
  const shownCats = CATEGORIES.filter((c) => config.services.includes(c) || items.some((i) => CATALOGUE_BY_ID.get(i.id)?.category === c))
  const otherCats = CATEGORIES.filter((c) => !shownCats.includes(c))

  const renderCat = (c: (typeof CATEGORIES)[number]) => (
    <section key={c} aria-labelledby={`cat-${c}`}>
      <h3 id={`cat-${c}`} className="mb-3 flex items-center gap-2 font-display text-xl font-bold">
        <span className="size-3.5 rounded-md border-2 border-plum" style={{ background: CATEGORY_META[c].color }} />
        {CATEGORY_META[c].label}
      </h3>
      <ul className="flex flex-col gap-2.5">
        {CATALOGUE.filter((e) => e.category === c).map((e) => {
          const q = qtyOf(e.id)
          const on = q > 0
          return (
            <li key={e.id} className={`flex flex-wrap items-center gap-3 rounded-2xl border-[2.5px] border-plum px-4 py-3 transition-colors duration-150 ${on ? "bg-white shadow-[0_3px_0_#29243B]" : "bg-cream"}`}>
              <div className="min-w-0 flex-1 basis-48">
                <p className="text-[15px] font-semibold">{e.name}</p>
                <p className="text-xs font-medium text-plum/65">
                  {money(e.unitPrice, config.currency)} {e.unitLabel}
                  {on && <span className="font-bold text-plum"> · {money(e.unitPrice * q, config.currency)}</span>}
                </p>
              </div>
              {on ? (
                <QtyStepper label={e.name} value={q} min={0} size="sm" onChange={(v) => setQty(e.id, v)} />
              ) : (
                <button type="button" onClick={() => setQty(e.id, e.qty(planContext(config)))} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-plum bg-white px-4 text-sm font-semibold transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 hover:bg-sun/40">
                  <Plus className="size-4" strokeWidth={3} aria-hidden /> Add
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )

  return (
    <div>
      <h2 className="font-display text-3xl font-bold">Make it yours</h2>
      <p className="mt-1 mb-6 text-plum/70">Add, remove or adjust anything. Your picks are kept in both plans.</p>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-8">
          {shownCats.map(renderCat)}
          {otherCats.length > 0 && (
            <details className="group rounded-2xl border-[2.5px] border-dashed border-plum/50 px-4 py-3">
              <summary className="cursor-pointer font-display text-lg font-semibold">More services ({otherCats.length})</summary>
              <div className="mt-5 flex flex-col gap-8">{otherCats.map(renderCat)}</div>
            </details>
          )}
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-6">
          <div className="toon-card bg-white p-5">
            <BudgetMeter used={total} budget={config.budget} currency={config.currency} />
            <p className="mt-3 text-sm font-medium text-plum/70">
              {items.length} item{items.length === 1 ? "" : "s"} · {money(config.guests > 0 ? total / config.guests : 0, config.currency)} per guest
            </p>
          </div>

          <div className="toon-card bg-grape/15 p-5">
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-xl border-2 border-plum bg-sun"><Sparkles className="size-5" aria-hidden /></span>
              <h3 className="font-display text-xl font-bold">AI assistant</h3>
            </div>
            <p className="mt-2 text-sm text-plum/75">Spots missing essentials and quantities that don&apos;t fit your guest count.</p>
            <button type="button" onClick={ask} disabled={thinking} className="toon-btn mt-4 w-full bg-white !py-2.5 !text-base disabled:opacity-70">
              <Wand2 className="size-4" aria-hidden /> {thinking ? "Looking over your list…" : suggestions ? "Check again" : "Suggest improvements"}
            </button>

            {suggestError && <p role="alert" className="mt-3 text-sm font-semibold text-coral">{suggestError}</p>}
            {suggestions && (
              <ul className="mt-4 flex flex-col gap-2.5" aria-live="polite">
                {suggestions.length === 0 && (
                  <li className="line-in flex items-center gap-2 rounded-2xl border-2 border-plum bg-mint px-3 py-2.5 text-sm font-semibold"><Check className="size-4" aria-hidden /> Looks great. Nothing to add.</li>
                )}
                {suggestions.map((s, i) => {
                  const e = CATALOGUE_BY_ID.get(s.id)!
                  return (
                    <li key={s.id} className="line-in rounded-2xl border-2 border-plum bg-white p-3" style={{ animationDelay: `${i * 50}ms` }}>
                      <p className="text-sm font-semibold">{s.kind === "fix" ? "Adjust" : "Add"}: {e.name} × {s.quantity}</p>
                      <p className="mt-0.5 text-xs text-plum/70">{s.reason}</p>
                      <button type="button" onClick={() => apply(s)} className="mt-2 min-h-9 rounded-full border-2 border-plum bg-sun px-3.5 text-xs font-bold transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95">
                        {s.kind === "fix" ? "Apply" : "Add it"}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
