"use client"

import * as React from "react"

export type Availability = "available" | "booked" | "past"
type Fn = (vendorId: string, iso: string) => Availability

const Ctx = React.createContext<Fn>(() => "available")

/** Supplies per-vendor booked dates (from the database) to calendars and filters below it. */
export function AvailabilityProvider({ booked, children }: { booked: Record<string, string[]>; children: React.ReactNode }) {
  const sets = React.useMemo(() => new Map(Object.entries(booked).map(([id, dates]) => [id, new Set(dates)])), [booked])
  const fn = React.useCallback<Fn>(
    (vendorId, iso) => {
      const d = new Date(`${iso}T00:00:00`)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (d < today) return "past"
      return sets.get(vendorId)?.has(iso) ? "booked" : "available"
    },
    [sets],
  )
  return <Ctx.Provider value={fn}>{children}</Ctx.Provider>
}

export const useAvailability = () => React.useContext(Ctx)
