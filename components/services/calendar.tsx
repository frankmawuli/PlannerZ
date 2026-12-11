"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import * as React from "react"

import { useAvailability } from "./availability-context"
import type { Vendor } from "@/modules/services/types"

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`

export function AvailabilityCalendar({ vendor, eventDate, picked, onPick }: { vendor: Vendor; eventDate: string; picked: string; onPick: (iso: string) => void }) {
  const availabilityOn = useAvailability()
  const start = new Date(`${eventDate}T00:00:00`)
  const [cursor, setCursor] = React.useState({ y: start.getFullYear(), m: start.getMonth() })
  const first = new Date(cursor.y, cursor.m, 1)
  const days = new Date(cursor.y, cursor.m + 1, 0).getDate()
  const offset = first.getDay()
  const shift = (n: number) => setCursor((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const label = first.toLocaleDateString("en", { month: "long", year: "numeric" })

  const nav = "grid size-10 place-items-center rounded-xl border-2 border-plum bg-white transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90 hover:bg-sun/40"

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-xl font-bold" aria-live="polite">{label}</h3>
        <div className="flex gap-2">
          <button type="button" className={nav} onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft className="size-5" aria-hidden /></button>
          <button type="button" className={nav} onClick={() => shift(1)} aria-label="Next month"><ChevronRight className="size-5" aria-hidden /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-plum/60" aria-hidden>
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {Array.from({ length: offset }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const d = i + 1
          const key = iso(cursor.y, cursor.m, d)
          const a = availabilityOn(vendor.id, key)
          const isEvent = key === eventDate
          const isPicked = key === picked
          return (
            <button
              key={key}
              type="button"
              disabled={a === "past"}
              onClick={() => onPick(key)}
              aria-pressed={isPicked}
              aria-label={`${new Date(`${key}T00:00:00`).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}: ${a}${isEvent ? ", your event date" : ""}`}
              className={`relative grid aspect-square place-items-center rounded-xl border-2 text-sm font-semibold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] enabled:active:scale-90 ${
                a === "past" ? "border-transparent text-plum/25" : a === "booked" ? "border-plum/30 bg-plum/[0.07] text-plum/45 line-through" : "border-plum bg-mint/60 enabled:hover:bg-mint"
              } ${isPicked ? "!bg-plum !text-cream !no-underline" : ""} ${isEvent ? "ring-4 ring-coral/70 ring-offset-1" : ""}`}
            >
              {d}
            </button>
          )
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-semibold text-plum/75">
        <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border-2 border-plum bg-mint/60" />Available</li>
        <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border-2 border-plum/30 bg-plum/[0.07]" />Booked</li>
        <li className="flex items-center gap-1.5"><span className="size-3.5 rounded ring-2 ring-coral/70" />Your event date</li>
      </ul>
    </div>
  )
}
