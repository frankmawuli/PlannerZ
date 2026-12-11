import type { Metadata } from "next"
import Link from "next/link"
// import { redirect } from "next/navigation"

import { Balloon, Gift, PartyHat, Sparkle, Star } from "@/components/landing/art"
import { auth } from "@/lib/auth"
import { TEMPLATES } from "@/modules/planner/templates"
import { getMockDashboardData } from "@/modules/dashboard/mock"
import { getDashboardData, type DashboardData } from "@/modules/dashboard/queries"

export const metadata: Metadata = { title: "Dashboard · PartyPlanner" }

// DEV MOCK: recommended plans are the planner templates. The real version ranks them by the user's history.
const RECOMMENDED = TEMPLATES.filter((t) => t.id !== "custom").slice(0, 4)

const CATEGORY_LABELS: Record<string, string> = {
  venue_setup: "Venue & setup",
  food_beverage: "Food & drinks",
  decorations: "Decorations",
  entertainment: "Entertainment",
  photography_media: "Photo & media",
  logistics_misc: "Logistics & misc",
}
const CATEGORY_COLORS = ["bg-coral", "bg-grape", "bg-sun", "bg-mint", "bg-coral/60", "bg-grape/60"]

const STATUS: Record<string, { label: string; className: string }> = {
  queued: { label: "Queued", className: "bg-sun" },
  generating: { label: "Generating…", className: "bg-sun" },
  completed: { label: "Plan ready", className: "bg-mint" },
  failed: { label: "Generation failed", className: "bg-coral" },
}

const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(n)

const pct = (value: number, total: number) => (total > 0 ? Math.min(100, Math.max(2, (value / total) * 100)) : 0)

function StatusChip({ status }: { status: string | null }) {
  const s = status ? STATUS[status] : null
  if (!s) return null
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border-2 border-plum px-3 py-0.5 text-xs font-bold ${s.className}`}>
      {s.label}
    </span>
  )
}

function Bar({ label, value, width, color, delay }: { label: string; value: string; width: number; color: string; delay: number }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm font-semibold">
        <span>{label}</span>
        <span className="font-display text-base">{value}</span>
      </div>
      <div className="h-5 overflow-hidden rounded-full border-[2.5px] border-plum bg-white">
        <div
          className={`bar-fill h-full rounded-full border-r-[2.5px] border-plum ${color}`}
          style={{ width: `${width}%`, ["--d" as string]: `${delay}ms` }}
        />
      </div>
    </div>
  )
}

function Card({ className = "", delay = 0, children }: { className?: string; delay?: number; children: React.ReactNode }) {
  return (
    <section className={`pop-in toon-card p-6 ${className}`} style={{ ["--d" as string]: `${delay}ms` }}>
      {children}
    </section>
  )
}

function Banner({ f }: { f: NonNullable<DashboardData["featured"]> }) {
  const d = f.eventDate
  const past = f.daysLeft < 0
  return (
    <section
      aria-label="Next event"
      className="pop-in toon-card relative overflow-hidden bg-gradient-to-br from-coral via-[#FF8FA3] to-sun p-6 sm:p-8"
      style={{ ["--d" as string]: "70ms" }}
    >
      <Balloon color="#7B61FF" className="bob absolute -top-3 right-24 hidden w-14 sm:block" style={{ ["--t" as string]: "5s" }} />
      <Balloon color="#06D6A0" className="bob absolute top-8 right-8 hidden w-12 sm:block" style={{ ["--t" as string]: "6s", ["--d" as string]: "300ms" }} />
      <Star className="bob absolute right-48 bottom-6 hidden size-9 sm:block" style={{ ["--t" as string]: "4s" }} />

      <div className="relative flex flex-wrap items-center gap-6">
        <div className="rounded-3xl border-[2.5px] border-plum bg-cream px-6 py-3 text-center shadow-[4px_4px_0_#29243B]">
          <div className="text-xs font-bold tracking-[0.16em] text-[#C9254A] uppercase">
            {d.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" })}
          </div>
          <div className="font-display text-5xl leading-none font-bold">{d.toLocaleDateString("en", { day: "numeric", timeZone: "UTC" })}</div>
          <div className="text-sm font-semibold text-plum/70">{d.toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" })}</div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={f.status} />
            <span className="rounded-full border-2 border-plum bg-white px-3 py-0.5 text-xs font-bold capitalize">{f.eventType}</span>
          </div>
          <h2 className="mt-2 font-display text-3xl leading-tight font-bold sm:text-4xl">{f.name}</h2>
          <p className="mt-1 text-sm font-semibold">
            {f.location} · {f.guestCount} guests
          </p>
          <p className="mt-3 font-display text-3xl font-bold text-white [text-shadow:2px_2px_0_#29243B]">
            {f.daysLeft === 0 ? "It's today!" : past ? `${Math.abs(f.daysLeft)} days ago` : `${f.daysLeft} day${f.daysLeft === 1 ? "" : "s"} to go`}
          </p>
        </div>
      </div>
    </section>
  )
}

export default async function DashboardPage() {
  const session = await auth()
  // TODO: re-enable the auth guard when done previewing
  // if (!session?.user?.id) redirect("/login")

  const userId = session?.user?.id
  // DEV MOCK: no session (guard off) shows sample data so the populated layout is visible.
  const data: DashboardData = userId ? await getDashboardData(userId) : getMockDashboardData()
  const firstName = (session?.user?.name ?? session?.user?.email ?? "Ama").split(/[ @]/)[0]
  const f = data.featured
  const plan = f?.plan ?? null

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="pop-in text-sm font-semibold text-plum/70">Welcome back</p>
          <h1 className="pop-in font-display text-4xl font-bold sm:text-5xl" style={{ ["--d" as string]: "40ms" }}>
            Hey {firstName}!
          </h1>
        </div>
        <Link href="/ai-planner" className="toon-btn pop-in bg-coral" style={{ ["--d" as string]: "80ms" }}>
          <Sparkle className="size-5" /> Plan a new event
        </Link>
      </header>

      {!f ? (
        <Card className="mt-8 flex flex-col items-center bg-white py-14 text-center" delay={100}>
          <div className="relative mb-6">
            <PartyHat className="bob w-24" style={{ ["--r" as string]: "-8deg" }} />
            <Gift className="bob absolute -right-16 bottom-0 w-14" style={{ ["--t" as string]: "4.5s" }} />
          </div>
          <h2 className="font-display text-3xl font-bold">No parties yet</h2>
          <p className="mt-2 max-w-sm text-plum/75">Tell the AI Planner about your event and your first plan will be ready in moments.</p>
          <Link href="/ai-planner" className="toon-btn mt-6 bg-coral">
            Plan my first event
          </Link>
        </Card>
      ) : (
        <div className="mt-8 flex flex-col gap-6">
          <Banner f={f} />

        
          <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            <div className="flex flex-col gap-6">
              <Card className="bg-white" delay={280}>
                <div className="mb-4 flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold">Recommended plans</h2>
                  <span className="text-xs font-semibold text-plum/65">Dev mode</span>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {RECOMMENDED.map((t) => (
                    <li key={t.id}>
                      <Link
                        href="/ai-planner"
                        className="nav-link flex items-center gap-3 rounded-2xl border-[2.5px] border-plum bg-cream px-3 py-2.5 hover:bg-sun/40"
                      >
                        <span className="size-10 shrink-0 rounded-xl border-[2.5px] border-plum" style={{ background: t.color }} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{t.name}</span>
                          <span className="block truncate text-xs font-medium text-plum/65">{t.blurb}</span>
                          <span className="block text-xs font-medium text-plum/65">{t.guests} guests · {Math.round(t.durationMin / 60)}h</span>
                        </span>
                        <span className="text-right">
                          <span className="block text-[11px] font-semibold text-plum/60">from</span>
                          <span className="block font-display text-base font-bold">{money(t.budget, "GHS")}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href="/ai-planner" className="toon-btn mt-5 w-full bg-white !py-2.5 !text-base">
                  Browse all templates
                </Link>
              </Card>
             

              
            </div>

            <div className="flex flex-col gap-6">
           

              <Card className="bg-white" delay={330}>
                <h2 className="mb-4 font-display text-2xl font-bold">Recent events</h2>
                <ul className="flex flex-col gap-2.5">
                  {data.recent.map((e) => (
                    <li key={e.id}>
                      <Link
                        href="/my-events"
                        className="nav-link flex items-center gap-3 rounded-2xl border-[2.5px] border-plum px-3 py-2.5 hover:bg-sun/40"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{e.name}</span>
                          <span className="block text-xs font-medium text-plum/65">
                            {e.eventDate.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
                          </span>
                        </span>
                        <StatusChip status={e.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
