"use client"

import * as React from "react"

import { readLocal, subscribeLocal, writeLocal } from "@/lib/local-store"
import { getMockEvents } from "@/modules/services/vendors"

const SHORTLIST_KEY = "pp:shortlist"
const EVENT_KEY = "pp:active-event"

export function useShortlist() {
  const raw = React.useSyncExternalStore(subscribeLocal, () => readLocal(SHORTLIST_KEY), () => null)
  const ids = React.useMemo<string[]>(() => {
    try {
      const v = raw ? JSON.parse(raw) : []
      return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []
    } catch {
      return []
    }
  }, [raw])
  const toggle = (id: string) => writeLocal(SHORTLIST_KEY, JSON.stringify(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  return { ids, has: (id: string) => ids.includes(id), toggle }
}

export function useActiveEvent() {
  const events = React.useMemo(() => getMockEvents(), [])
  const id = React.useSyncExternalStore(subscribeLocal, () => readLocal(EVENT_KEY), () => null)
  const event = events.find((e) => e.id === id) ?? events[0]
  return { events, event, setEventId: (v: string) => writeLocal(EVENT_KEY, v) }
}
