"use client"

import { CalendarHeart } from "lucide-react"

import type { MockEvent } from "@/modules/services/types"

export const prettyDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", year: "numeric" })

export function EventPicker({ events, event, onChange }: { events: MockEvent[]; event: MockEvent; onChange: (id: string) => void }) {
  return (
    <div className="toon-card flex flex-wrap items-center gap-3 !rounded-3xl bg-white px-4 py-3 !shadow-[4px_4px_0_#29243B]">
      <span className="grid size-10 place-items-center rounded-xl border-2 border-plum bg-sun"><CalendarHeart className="size-5" aria-hidden /></span>
      <div className="min-w-0 flex-1 basis-44">
        <label htmlFor="event-picker" className="block text-xs font-semibold tracking-wide text-plum/60 uppercase">Planning for</label>
        <select id="event-picker" value={event.id} onChange={(e) => onChange(e.target.value)} className="w-full cursor-pointer bg-transparent font-display text-lg font-bold outline-none focus-visible:underline">
          {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>
      <p className="text-sm font-semibold text-plum/75">{prettyDate(event.date)} · {event.location} · {event.guests} guests</p>
    </div>
  )
}
