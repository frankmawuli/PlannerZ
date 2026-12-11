"use client"

import * as React from "react"

import { readLocal, subscribeLocal, writeLocal } from "@/lib/local-store"
import type { MockEvent } from "@/modules/services/types"

const EVENT_KEY = "pp:active-event"

/** Shortlist backed by /api/favorites. Updates instantly and rolls back if the request fails. */
export function useShortlist(initial: string[]) {
  const [ids, setIds] = React.useState(initial)
  const toggle = async (id: string) => {
    const had = ids.includes(id)
    setIds((cur) => (had ? cur.filter((x) => x !== id) : [...cur, id]))
    try {
      const res = await fetch(had ? `/api/favorites?vendorId=${encodeURIComponent(id)}` : "/api/favorites", {
        method: had ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: had ? undefined : JSON.stringify({ vendorId: id }),
      })
      if (!res.ok) throw new Error("favorite failed")
    } catch {
      setIds((cur) => (had ? [...cur, id] : cur.filter((x) => x !== id)))
    }
  }
  return { ids, has: (id: string) => ids.includes(id), toggle }
}

const NO_EVENT: MockEvent = {
  id: "none",
  name: "No event yet",
  type: "Party",
  date: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  location: "Accra",
  budget: 10000,
  guests: 50,
  needs: [],
}

export function useActiveEvent(events: MockEvent[]) {
  const id = React.useSyncExternalStore(subscribeLocal, () => readLocal(EVENT_KEY), () => null)
  const event = events.find((e) => e.id === id) ?? events[0] ?? NO_EVENT
  const list = events.length ? events : [NO_EVENT]
  return { events: list, event, hasEvent: events.length > 0, setEventId: (v: string) => writeLocal(EVENT_KEY, v) }
}

