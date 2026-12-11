"use client"

import { CATEGORIES, CATEGORY_META, ESSENTIALS, type EssentialKey, type PlannerConfig } from "@/modules/planner/types"
import { Chip, FieldError, Label, QtyStepper, formatDuration, money } from "./ui"

export type DetailErrors = Partial<Record<"name" | "date" | "location" | "guests" | "budget" | "services", string>>

export function validateDetails(c: PlannerConfig): DetailErrors {
  const e: DetailErrors = {}
  const today = new Date().toISOString().slice(0, 10)
  if (c.name.trim().length < 2) e.name = "Give your party a name"
  if (!c.date) e.date = "Pick a date"
  else if (c.date < today) e.date = "That date has already passed"
  if (c.location.trim().length < 2) e.location = "Where is it happening?"
  if (!(c.guests >= 1)) e.guests = "You need at least one guest"
  if (!(c.budget > 0)) e.budget = "Set a budget so we can stay within it"
  if (c.services.length === 0) e.services = "Choose at least one service"
  return e
}

export function StepDetails({
  config,
  errors,
  onChange,
}: {
  config: PlannerConfig
  errors: DetailErrors
  onChange: (patch: Partial<PlannerConfig>) => void
}) {
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div>
      <h2 className="font-display text-3xl font-bold">Tell us about the party</h2>
      <p className="mt-1 mb-6 text-plum/70">We&apos;ll use these to size everything and keep you inside your budget.</p>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Label htmlFor="name">Party name</Label>
          <input id="name" className="toon-input" value={config.name} onChange={(e) => onChange({ name: e.target.value })} placeholder="Petter's 30th" aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-err" : undefined} autoComplete="off" />
          <FieldError id="name-err" message={errors.name} />
        </div>

        <div>
          <Label htmlFor="date">Date</Label>
          <input id="date" type="date" min={today} className="toon-input" value={config.date} onChange={(e) => onChange({ date: e.target.value })} aria-invalid={!!errors.date} aria-describedby={errors.date ? "date-err" : undefined} />
          <FieldError id="date-err" message={errors.date} />
        </div>
        <div>
          <Label htmlFor="time">Start time</Label>
          <input id="time" type="time" className="toon-input" value={config.startTime} onChange={(e) => onChange({ startTime: e.target.value })} />
        </div>

        <div>
          <Label hint="How long should it run?">Duration</Label>
          <QtyStepper label="duration" value={config.durationMin} min={60} max={24 * 60} step={30} format={formatDuration} onChange={(v) => onChange({ durationMin: v })} />
        </div>
        <div>
          <Label hint="Everyone you plan to invite">Number of guests</Label>
          <QtyStepper label="guests" value={config.guests} min={1} max={5000} step={5} onChange={(v) => onChange({ guests: v })} />
          <FieldError id="guests-err" message={errors.guests} />
        </div>

        <div>
          <Label htmlFor="budget" hint="The most you want to spend">Budget limit</Label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-bold text-plum/60">{config.currency}</span>
            <input id="budget" inputMode="numeric" className="toon-input !pl-16" value={config.budget || ""} onChange={(e) => onChange({ budget: Number(e.target.value.replace(/\D/g, "")) })} placeholder="15000" aria-invalid={!!errors.budget} aria-describedby={errors.budget ? "budget-err" : undefined} />
          </div>
          <FieldError id="budget-err" message={errors.budget} />
          {config.budget > 0 && config.guests > 0 && (
            <p className="mt-1.5 text-xs font-semibold text-plum/60">About {money(config.budget / config.guests, config.currency)} per guest</p>
          )}
        </div>
        <div>
          <Label htmlFor="location">Location</Label>
          <input id="location" className="toon-input" value={config.location} onChange={(e) => onChange({ location: e.target.value })} placeholder="Accra" aria-invalid={!!errors.location} aria-describedby={errors.location ? "loc-err" : undefined} autoComplete="off" />
          <FieldError id="loc-err" message={errors.location} />
        </div>

        <fieldset className="md:col-span-2">
          <legend className="mb-1.5 text-sm font-semibold">Required services</legend>
          <div className="flex flex-wrap gap-2.5">
            {CATEGORIES.map((c) => (
              <Chip key={c} selected={config.services.includes(c)} onClick={() => onChange({ services: toggle(config.services, c) })}>
                {CATEGORY_META[c].label}
              </Chip>
            ))}
          </div>
          <FieldError id="svc-err" message={errors.services} />
        </fieldset>

        <fieldset className="md:col-span-2">
          <legend className="text-sm font-semibold">Food, drinks and other essentials</legend>
          <p className="mb-2 text-xs font-medium text-plum/60">Ticked essentials are always included in your plans.</p>
          <div className="flex flex-wrap gap-2.5">
            {ESSENTIALS.map((e) => (
              <Chip key={e.key} hint={e.hint} selected={config.essentials.includes(e.key)} onClick={() => onChange({ essentials: toggle<EssentialKey>(config.essentials, e.key) })}>
                {e.label}
              </Chip>
            ))}
          </div>
        </fieldset>

        <div className="md:col-span-2">
          <Label htmlFor="notes" hint="Dietary needs, theme, must-haves, anything else">Notes (optional)</Label>
          <textarea id="notes" rows={3} className="toon-input resize-none" value={config.notes} onChange={(e) => onChange({ notes: e.target.value })} placeholder="Vegetarian options please. Gold and white theme." />
        </div>
      </div>
    </div>
  )
}
