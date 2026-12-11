"use client"

import { ArrowLeft, BadgeCheck, Check, Clock, MapPin, Star, Users } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { money } from "@/components/planner/ui"
import { CATEGORY_INFO, type MockEvent, type Vendor } from "@/modules/services/types"
import { AvailabilityCalendar } from "./calendar"
import { AvailabilityProvider, useAvailability } from "./availability-context"
import { EventPicker, prettyDate } from "./event-picker"
import { RequestDialog, type RequestMode } from "./request-dialog"
import { useActiveEvent, useShortlist } from "./use-services-state"
import { HeartButton } from "./vendor-card"
import { VendorArt } from "./vendor-art"

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`size-4 ${i <= Math.round(value) ? "fill-sun text-plum" : "text-plum/25"}`} strokeWidth={2.5} aria-hidden />)}
    </span>
  )
}

type DetailProps = { vendor: Vendor; events: MockEvent[]; favorites: string[]; booked: Record<string, string[]>; distribution: { stars: number; count: number }[] }

export function VendorDetail(props: DetailProps) {
  return (
    <AvailabilityProvider booked={props.booked}>
      <VendorDetailInner {...props} />
    </AvailabilityProvider>
  )
}

function VendorDetailInner({ vendor, events: eventList, favorites, distribution }: DetailProps) {
  const availabilityOn = useAvailability()
  const { events, event, hasEvent, setEventId } = useActiveEvent(eventList)
  const shortlist = useShortlist(favorites)
  const [shot, setShot] = React.useState(0)
  const [pkgIdx, setPkgIdx] = React.useState(1)
  const [picked, setPicked] = React.useState<string | null>(null)
  const [mode, setMode] = React.useState<RequestMode | null>(null)

  const pkg = vendor.packages[pkgIdx]
  const checkDate = picked ?? event.date
  const eventAvail = availabilityOn(vendor.id, event.date)
  const checkAvail = availabilityOn(vendor.id, checkDate)
  const info = CATEGORY_INFO[vendor.category]

  const dist = distribution.map((d) => ({ s: d.stars, count: d.count }))
  const distMax = Math.max(1, ...dist.map((d) => d.count))

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <Link href="/explore-services" className="inline-flex min-h-10 items-center gap-1.5 rounded-md text-sm font-semibold text-plum/75 hover:text-coral"><ArrowLeft className="size-4" aria-hidden /> All services</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        {/* gallery */}
        <div className="pop-in">
          <VendorArt key={shot} category={vendor.category} variant={vendor.gallery[shot]} iconClass="size-1/3" className="step-in toon-card h-72 sm:h-96" />
          <div className="mt-4 grid grid-cols-4 gap-3" role="group" aria-label="Gallery">
            {vendor.gallery.map((v, i) => (
              <button key={i} type="button" onClick={() => setShot(i)} aria-label={`Photo ${i + 1}`} aria-pressed={shot === i} className={`overflow-hidden rounded-2xl border-[2.5px] border-plum transition-[transform,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 ${shot === i ? "shadow-[0_4px_0_#7B61FF] ring-4 ring-grape/40" : ""}`}>
                <VendorArt category={vendor.category} variant={v} iconClass="size-1/2" className="h-20" />
              </button>
            ))}
          </div>
        </div>

        {/* title + booking */}
        <div className="flex flex-col gap-5">
          <div className="pop-in" style={{ ["--d" as string]: "50ms" }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="rounded-full border-2 border-plum px-3 py-0.5 text-xs font-bold" style={{ background: info.tint }}>{info.label}</span>
                <h1 className="mt-2 font-display text-4xl leading-tight font-bold">{vendor.name}</h1>
              </div>
              <HeartButton saved={shortlist.has(vendor.id)} onToggle={() => shortlist.toggle(vendor.id)} name={vendor.name} />
            </div>
            <p className="mt-2 text-plum/75">{vendor.tagline}</p>
            <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-semibold">
              <li className="flex items-center gap-1.5"><Stars value={vendor.rating} />{vendor.rating.toFixed(1)} <span className="font-medium text-plum/60">({vendor.reviewCount} reviews)</span></li>
              <li className="flex items-center gap-1"><MapPin className="size-4" aria-hidden />{vendor.location}</li>
              {vendor.verified && <li className="flex items-center gap-1 text-[#05936F]"><BadgeCheck className="size-4" aria-hidden />Verified</li>}
            </ul>
          </div>

          <aside className="pop-in toon-card bg-white p-5 lg:sticky lg:top-6" style={{ ["--d" as string]: "100ms" }} aria-label="Booking">
            <EventPicker events={events} event={event} onChange={setEventId} />
            <div className={`mt-4 flex items-center gap-2 rounded-2xl border-2 border-plum px-3 py-2.5 text-sm font-semibold ${eventAvail === "available" ? "bg-mint" : "bg-coral/80"}`} role="status">
              {eventAvail === "available" ? <Check className="size-4 shrink-0" strokeWidth={3} aria-hidden /> : <Clock className="size-4 shrink-0" aria-hidden />}
              {eventAvail === "available" ? `Available on ${prettyDate(event.date)}` : `Booked on ${prettyDate(event.date)}. Try another date or request a quote.`}
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-sm font-semibold text-plum/70">{pkg.name} package</span>
              <span className="font-display text-3xl font-bold">{money(pkg.price)}</span>
            </div>
            <div className="mt-4 flex flex-col gap-3">
              <button type="button" onClick={() => eventAvail === "available" && setMode("book")} aria-disabled={eventAvail !== "available"} className={`toon-btn w-full bg-coral ${eventAvail !== "available" ? "opacity-50" : ""}`}>
                Book for {event.name.length > 20 ? event.name.slice(0, 18) + "…" : event.name}
              </button>
              <button type="button" onClick={() => setMode("quote")} className="toon-btn w-full bg-white">Request quote</button>
            </div>
            <p className="mt-3 text-center text-xs font-medium text-plum/60">Replies {vendor.responseTime.toLowerCase()} · free to ask</p>
          </aside>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-10">
          <section aria-labelledby="about-h" className="pop-in" style={{ ["--d" as string]: "150ms" }}>
            <h2 id="about-h" className="font-display text-2xl font-bold">About</h2>
            <p className="mt-2 leading-relaxed text-plum/80">{vendor.about}</p>
            <ul className="mt-4 flex flex-wrap gap-2.5 text-sm font-semibold">
              <li className="rounded-full bg-plum/[0.07] px-3.5 py-1.5">{vendor.years} years in business</li>
              <li className="rounded-full bg-plum/[0.07] px-3.5 py-1.5">Replies {vendor.responseTime.toLowerCase()}</li>
              {vendor.capacity && <li className="flex items-center gap-1.5 rounded-full bg-plum/[0.07] px-3.5 py-1.5"><Users className="size-4" aria-hidden />{vendor.capacity}</li>}
            </ul>
          </section>

          <section aria-labelledby="pk-h">
            <h2 id="pk-h" className="mb-4 font-display text-2xl font-bold">Packages and prices</h2>
            <div role="radiogroup" aria-label="Package" className="grid gap-4 md:grid-cols-3">
              {vendor.packages.map((p, i) => (
                <button key={p.name} type="button" role="radio" aria-checked={pkgIdx === i} onClick={() => setPkgIdx(i)} className={`toon-card relative flex flex-col gap-2 p-4 text-left transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] ${pkgIdx === i ? "-translate-y-1 bg-[#FFFBF0] !shadow-[6px_6px_0_#7B61FF] ring-4 ring-grape/40" : "bg-white"}`}>
                  {p.popular && <span className="absolute -top-3 right-3 rounded-full border-2 border-plum bg-coral px-2.5 py-0.5 text-[11px] font-bold">Most booked</span>}
                  <span className="font-display text-xl font-bold">{p.name}</span>
                  <span className="font-display text-3xl font-bold">{money(p.price)}</span>
                  <span className="text-xs font-medium text-plum/65">{p.blurb}</span>
                  <ul className="mt-2 flex flex-col gap-1.5 text-[13px] font-medium">
                    {p.includes.map((x) => <li key={x} className="flex gap-1.5"><Check className="mt-0.5 size-3.5 shrink-0 text-[#05936F]" strokeWidth={3.4} aria-hidden />{x}</li>)}
                  </ul>
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="rv-h">
            <h2 id="rv-h" className="mb-4 font-display text-2xl font-bold">Reviews</h2>
            <div className="toon-card flex flex-wrap items-center gap-6 bg-white p-5">
              <div className="text-center">
                <p className="font-display text-6xl leading-none font-bold">{vendor.rating.toFixed(1)}</p>
                <Stars value={vendor.rating} />
                <p className="mt-1 text-xs font-semibold text-plum/65">{vendor.reviewCount} reviews</p>
              </div>
              <ul className="min-w-48 flex-1 space-y-1.5">
                {dist.map((d) => (
                  <li key={d.s} className="flex items-center gap-2 text-xs font-bold">
                    <span className="w-3">{d.s}</span>
                    <span className="h-3 flex-1 overflow-hidden rounded-full border-2 border-plum bg-cream"><span className="meter-fill block h-full w-full bg-sun" style={{ transform: `scaleX(${d.count / distMax})` }} /></span>
                  </li>
                ))}
              </ul>
            </div>
            <ul className="mt-4 flex flex-col gap-3">
              {vendor.reviews.map((r, i) => (
                <li key={i} className="rounded-2xl border-[2.5px] border-plum bg-white p-4">
                  <div className="flex items-center justify-between gap-3 text-sm font-bold"><span>{r.author}</span><span className="font-medium text-plum/60">{r.when}</span></div>
                  <Stars value={r.rating} />
                  <p className="mt-1.5 text-sm leading-relaxed text-plum/80">{r.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="cal-h" className="h-fit">
          <h2 id="cal-h" className="mb-4 font-display text-2xl font-bold">Availability</h2>
          <div className="toon-card bg-white p-5">
            <AvailabilityCalendar vendor={vendor} eventDate={event.date} picked={checkDate} onPick={setPicked} />
            <p className={`mt-4 rounded-2xl border-2 border-plum px-3 py-2 text-sm font-semibold ${checkAvail === "available" ? "bg-mint" : "bg-plum/10"}`} role="status">
              {prettyDate(checkDate)}: {checkAvail === "available" ? "available" : checkAvail === "past" ? "in the past" : "already booked"}
            </p>
          </div>
        </section>
      </div>

      <RequestDialog vendor={vendor} pkg={pkg} event={event} hasEvent={hasEvent} mode={mode} onClose={() => setMode(null)} />
    </main>
  )
}
