"use client"

import { ChevronLeft, ChevronRight, Heart, Search, SearchX, Sparkles, X } from "lucide-react"
import * as React from "react"

import { CATEGORY_INFO, LOCATIONS, VENDOR_CATEGORIES, type MockEvent, type Vendor, type VendorCategory } from "@/modules/services/types"
import { recommendFor } from "@/modules/services/recommend"
import { AvailabilityProvider, useAvailability } from "./availability-context"
import { EventPicker, prettyDate } from "./event-picker"
import { useActiveEvent, useShortlist } from "./use-services-state"
import { VendorCard } from "./vendor-card"

const PRICE_BANDS = [
  { id: "any", label: "Any price", test: () => true },
  { id: "u1", label: "Under ₵1,000", test: (p: number) => p < 1000 },
  { id: "1-2.5", label: "₵1,000 – ₵2,500", test: (p: number) => p >= 1000 && p <= 2500 },
  { id: "2.5-5", label: "₵2,500 – ₵5,000", test: (p: number) => p > 2500 && p <= 5000 },
  { id: "5p", label: "₵5,000+", test: (p: number) => p > 5000 },
]
const PAGE_SIZE = 9
const pageBtn = "grid size-11 place-items-center rounded-full border-[2.5px] border-plum font-display text-base font-semibold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 disabled:pointer-events-none"
const RATINGS =[0, 4, 4.5, 4.8]
const SORTS = [
  { id: "top", label: "Top rated" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
  { id: "reviews", label: "Most reviewed" },
]

const select = "toon-input cursor-pointer !py-2.5 !pr-9 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2329243B%22 stroke-width=%223%22 stroke-linecap=%22round%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_0.8rem_center] bg-no-repeat"

export function Explore(props: { vendors: Vendor[]; booked: Record<string, string[]>; events: MockEvent[]; favorites: string[] }) {
  return (
    <AvailabilityProvider booked={props.booked}>
      <ExploreInner {...props} />
    </AvailabilityProvider>
  )
}

function ExploreInner({ vendors: all, events: eventList, favorites }: { vendors: Vendor[]; booked: Record<string, string[]>; events: MockEvent[]; favorites: string[] }) {
  const availabilityOn = useAvailability()
  const { events, event, setEventId } = useActiveEvent(eventList)
  const shortlist = useShortlist(favorites)

  const [query, setQuery] = React.useState("")
  const [category, setCategory] = React.useState<VendorCategory | null>(null)
  const [location, setLocation] = React.useState("all")
  const [band, setBand] = React.useState("any")
  const [minRating, setMinRating] = React.useState(0)
  const [onlyFree, setOnlyFree] = React.useState(false)
  const [sort, setSort] = React.useState("top")
  const [tab, setTab] = React.useState<"all" | "shortlist">("all")

  const recs = React.useMemo(() => recommendFor(event, all, availabilityOn, 8), [event, all, availabilityOn])

  const results = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const test = PRICE_BANDS.find((b) => b.id === band)!.test
    const list = all.filter(
      (v) =>
        (tab === "all" || shortlist.has(v.id)) &&
        (!category || v.category === category) &&
        (location === "all" || v.location === location) &&
        test(v.startingPrice) &&
        v.rating >= minRating &&
        (!onlyFree || availabilityOn(v.id, event.date) === "available") &&
        (!q || `${v.name} ${v.tagline} ${v.location} ${CATEGORY_INFO[v.category].label}`.toLowerCase().includes(q)),
    )
    const by: Record<string, (a: Vendor, b: Vendor) => number> = {
      top: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      low: (a, b) => a.startingPrice - b.startingPrice,
      high: (a, b) => b.startingPrice - a.startingPrice,
      reviews: (a, b) => b.reviewCount - a.reviewCount,
    }
    return [...list].sort(by[sort])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, query, category, location, band, minRating, onlyFree, sort, tab, event.date, shortlist.ids, availabilityOn])

  // Pagination: the page resets whenever the filters, sort or tab change (tracked by key, no effect needed).
  const filterKey = [query, category, location, band, minRating, onlyFree, sort, tab].join("|")
  const [pageState, setPageState] = React.useState({ key: filterKey, n: 1 })
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const page = Math.min(pageState.key === filterKey ? pageState.n : 1, pageCount)
  const visible = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const resultsRef = React.useRef<HTMLElement>(null)
  const goTo = (n: number) => {
    setPageState({ key: filterKey, n })
    resultsRef.current?.scrollIntoView({ block: "start" })
  }

  const filtersOn =!!query || !!category || location !== "all" || band !== "any" || minRating > 0 || onlyFree
  const clear = () => { setQuery(""); setCategory(null); setLocation("all"); setBand("any"); setMinRating(0); setOnlyFree(false) }

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="pop-in text-sm font-semibold text-plum/70">Explore Services</p>
          <h1 className="pop-in font-display text-4xl font-bold sm:text-5xl" style={{ ["--d" as string]: "40ms" }}>Find your party people</h1>
        </div>
       
      </header>

      {/* search */}
      <div className="pop-in relative" style={{ ["--d" as string]: "110ms" }}>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-plum/60" aria-hidden />
        <input type="search" aria-label="Search vendors" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search caterers, DJs, venues, cakes…" className="toon-input !pl-12" />
      </div>

      {/* categories */}
      <div className="pop-in mt-4 flex gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none]" role="radiogroup" aria-label="Category" style={{ ["--d" as string]: "140ms" }}>
        {([null, ...VENDOR_CATEGORIES] as (VendorCategory | null)[]).map((c) => {
          const on = category === c
          return (
            <button key={c ?? "all"} type="button" role="radio" aria-checked={on} onClick={() => setCategory(c)} className={`min-h-11 shrink-0 rounded-full border-[2.5px] border-plum px-5 font-display text-base font-semibold transition-[transform,background-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 ${on ? "bg-plum text-cream shadow-[0_3px_0_#7B61FF]" : "bg-white hover:bg-sun/40"}`}>
              {c ? CATEGORY_INFO[c].plural : "All"}
            </button>
          )
        })}
      </div>

      {/* filters */}
      <div className="pop-in mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]" style={{ ["--d" as string]: "170ms" }}>
        <select aria-label="Location" className={select} value={location} onChange={(e) => setLocation(e.target.value)}>
          <option value="all">All locations</option>
          {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select aria-label="Price range" className={select} value={band} onChange={(e) => setBand(e.target.value)}>
          {PRICE_BANDS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        <select aria-label="Minimum rating" className={select} value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
          {RATINGS.map((r) => <option key={r} value={r}>{r ? `${r.toFixed(1)}+ stars` : "Any rating"}</option>)}
        </select>
        <select aria-label="Sort by" className={select} value={sort} onChange={(e) => setSort(e.target.value)}>
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      
      </div>

     

      {/* results */}
      <section ref={resultsRef} className="mt-10 scroll-mt-6" aria-labelledby="res-h">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2" role="tablist" aria-label="Vendor list">
            {(["all", "shortlist"] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`inline-flex min-h-11 items-center gap-2 rounded-full border-[2.5px] border-plum px-4 font-display text-base font-semibold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 ${tab === t ? "bg-sun shadow-[0_3px_0_#29243B]" : "bg-white hover:bg-sun/30"}`}>
                {t === "all" ? "All vendors" : <><Heart className="size-4 fill-coral text-coral" aria-hidden /> Shortlist <span className="rounded-full bg-plum px-2 text-xs text-cream">{shortlist.ids.length}</span></>}
              </button>
            ))}
          </div>
          <p id="res-h" className="text-sm font-semibold text-plum/70" aria-live="polite">{results.length} vendor{results.length === 1 ? "" : "s"}{filtersOn && (
            <button type="button" onClick={clear} className="ml-3 inline-flex items-center gap-1 rounded-md font-bold text-coral underline underline-offset-4"><X className="size-3.5" aria-hidden />Clear filters</button>
          )}</p>
        </div>

        {results.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((v) => (
              <VendorCard key={v.id} vendor={v} saved={shortlist.has(v.id)} onToggle={() => shortlist.toggle(v.id)} eventDate={event.date} />
            ))}
          </div>
        ) : (
          <div className="toon-card flex flex-col items-center gap-3 bg-white px-6 py-14 text-center">
            <SearchX className="size-10 text-plum/60" aria-hidden />
            <h3 className="font-display text-2xl font-bold">{tab === "shortlist" && !filtersOn ? "Your shortlist is empty" : "No vendors match"}</h3>
            <p className="max-w-sm text-plum/70">{tab === "shortlist" && !filtersOn ? "Tap the heart on any vendor to save it here and compare later." : `Try loosening a filter${onlyFree ? ` or turning off availability for ${prettyDate(event.date)}` : ""}.`}</p>
            {filtersOn && <button type="button" onClick={clear} className="toon-btn bg-coral !py-2.5 !text-base">Clear filters</button>}
          </div>
        )}
        {pageCount > 1 && (
          <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={() => goTo(page - 1)} disabled={page === 1} aria-label="Previous page" className={`${pageBtn} bg-white disabled:opacity-40`}><ChevronLeft className="size-5" aria-hidden /></button>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" onClick={() => goTo(n)} aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined} className={`${pageBtn} ${n === page ? "bg-plum text-cream shadow-[0_3px_0_#7B61FF]" : "bg-white hover:bg-sun/40"}`}>{n}</button>
            ))}
            <button type="button" onClick={() => goTo(page + 1)} disabled={page === pageCount} aria-label="Next page" className={`${pageBtn} bg-white disabled:opacity-40`}><ChevronRight className="size-5" aria-hidden /></button>
          </nav>
        )}
        {results.length > 0 && <p className="mt-3 text-center text-xs font-semibold text-plum/60">Showing {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + visible.length} of {results.length}</p>}
        <p className="mt-6 text-xs font-medium text-plum/50">Dev mode: vendors, prices and availability are sample data.</p>
      </section>
    </div>
  )
}
