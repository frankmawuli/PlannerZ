"use client"

import { Minus, Plus } from "lucide-react"
import * as React from "react"

export const money = (n: number, currency = "GHS") =>
  new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(n)

export function formatDuration(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

export function Label({ htmlFor, children, hint }: { htmlFor?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold">
        {children}
      </label>
      {hint && <p className="text-xs font-medium text-plum/60">{hint}</p>}
    </div>
  )
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <div className="field-error" id={id} role="alert">
      <p className="pt-1.5 text-sm font-semibold text-coral">{message}</p>
    </div>
  )
}

export function Chip({
  selected,
  onClick,
  children,
  hint,
}: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
  hint?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onClick}
      title={hint}
      className={`min-h-11 rounded-full border-[2.5px] border-plum px-4 text-sm font-semibold transition-[transform,background-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] ${
        selected ? "bg-sun shadow-[0_3px_0_#29243B]" : "bg-white hover:bg-sun/30"
      }`}
    >
      <span className="inline-flex items-center gap-2">
        <span
          className={`grid size-4 place-items-center rounded-full border-2 border-plum transition-colors duration-150 ${selected ? "bg-plum" : "bg-white"}`}
          aria-hidden
        >
          <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="#FFD166" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: selected ? 1 : 0, transition: "opacity 120ms" }}>
            <path d="M2.5 6.5l2.2 2.2L9.5 3.5" />
          </svg>
        </span>
        {children}
      </span>
    </button>
  )
}

export function QtyStepper({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  label,
  format,
  size = "md",
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  label: string
  format?: (v: number) => string
  size?: "sm" | "md"
}) {
  const btn = `grid place-items-center rounded-xl border-2 border-plum bg-white transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90 enabled:hover:bg-sun/40 disabled:opacity-40 ${size === "sm" ? "size-9" : "size-11"}`
  return (
    <div className="inline-flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className={btn} aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        <Minus className="size-4" strokeWidth={3} aria-hidden />
      </button>
      <output className={`min-w-12 text-center font-display font-bold tabular-nums ${size === "sm" ? "text-lg" : "text-2xl"}`} aria-live="polite">
        {format ? format(value) : value}
      </output>
      <button type="button" className={btn} aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        <Plus className="size-4" strokeWidth={3} aria-hidden />
      </button>
    </div>
  )
}

export function BudgetMeter({ used, budget, currency }: { used: number; budget: number; currency: string }) {
  const ratio = budget > 0 ? used / budget : 0
  const color = ratio > 1 ? "bg-coral" : ratio > 0.85 ? "bg-sun" : "bg-mint"
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm font-semibold">
        <span>{ratio > 1 ? "Over budget" : "Budget used"}</span>
        <span className="font-display text-base">
          {money(used, currency)} <span className="text-plum/55">/ {money(budget, currency)}</span>
        </span>
      </div>
      <div className="h-5 overflow-hidden rounded-full border-[2.5px] border-plum bg-white" role="meter" aria-valuemin={0} aria-valuemax={budget} aria-valuenow={Math.round(used)} aria-label="Budget used">
        <div className={`meter-fill h-full w-full rounded-full border-r-[2.5px] border-plum ${color}`} style={{ transform: `scaleX(${Math.min(1, Math.max(0.02, ratio))})` }} />
      </div>
    </div>
  )
}
