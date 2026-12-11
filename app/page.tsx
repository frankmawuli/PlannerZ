import Link from "next/link"

import {
  Balloon,
  Cake,
  Cupcake,
  Gift,
  IceCream,
  Logo,
  PartyHat,
  Sparkle,
  Squiggle,
  Star,
  Sushi,
} from "@/components/landing/art"
import { Checklist } from "@/components/landing/checklist"
import { Reveal } from "@/components/landing/reveal"

const OCCASIONS = [
  "Birthdays", "Weddings", "Baby showers", "Graduations", "Office parties",
  "Anniversaries", "Housewarmings", "Reunions",
]

const STEPS = [
  { n: "1", title: "Tell us the vibe", body: "Pick the occasion, date, guest count and budget. That's the whole brief.", color: "bg-sun" },
  { n: "2", title: "Get a full plan", body: "AI drafts your timeline, to-dos, budget split and supplier ideas in seconds.", color: "bg-mint" },
  { n: "3", title: "Party, stress-free", body: "Track guests, payments and tasks in one place. Tweak anything, anytime.", color: "bg-coral" },
]

function BudgetBar({ label, value, pct, color, delay }: { label: string; value: string; pct: number; color: string; delay: number }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm font-semibold">
        <span>{label}</span>
        <span className="font-display text-base">{value}</span>
      </div>
      <div className="h-5 overflow-hidden rounded-full border-2 border-plum bg-white">
        <div
          className={`bar-fill h-full rounded-full border-r-2 border-plum ${color}`}
          style={{ width: `${pct}%`, ["--d" as string]: `${delay}ms` }}
        />
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <main className="landing min-h-svh font-body">
      {/* NAV */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" aria-label="PartyPlanner home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-8 text-[15px] font-medium md:flex">
          <a href="#features" className="rounded-md hover:text-coral">Features</a>
          <a href="#how" className="rounded-md hover:text-coral">How it works</a>
          <a href="#start" className="rounded-md hover:text-coral">Pricing: free</a>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="hidden rounded-md px-2 font-semibold hover:text-coral sm:block">
            Sign in
          </Link>
          <Link href="/signup" className="toon-btn bg-coral !px-5 !py-2 !text-base text-white">
            Start planning
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-14">
        <div>
          <p
            className="pop-in toon-card mb-6 inline-flex items-center gap-2 bg-white !rounded-full px-4 py-1.5 text-sm font-semibold !shadow-[3px_3px_0_#29243B]"
            style={{ ["--d" as string]: "0ms" }}
          >
            <Sparkle className="size-4" /> Your party, planned by AI
          </p>
          <h1
            className="pop-in font-display text-[clamp(2.8rem,7vw,5.2rem)] leading-[0.98] font-bold tracking-tight"
            style={{ ["--d" as string]: "70ms" }}
          >
            Throw the party
            <br />
            <span className="relative inline-block text-coral">
              everyone talks
              <Squiggle className="absolute -bottom-3 left-0 h-4 w-full" />
            </span>{" "}
            about.
          </h1>
          <p
            className="pop-in mt-7 max-w-md text-lg leading-relaxed text-plum/80"
            style={{ ["--d" as string]: "140ms" }}
          >
            Budget, guests, suppliers and to-dos in one joyful dashboard. Tell us the occasion and we&apos;ll
            draft the whole plan for you.
          </p>
          <div className="pop-in mt-9 flex flex-wrap items-center gap-4" style={{ ["--d" as string]: "210ms" }}>
            <Link href="/signup" className="toon-btn bg-coral text-white">
              Plan my party <span aria-hidden>→</span>
            </Link>
            <a href="#features" className="toon-btn bg-white">
              See what&apos;s inside
            </a>
          </div>
          <p className="pop-in mt-6 text-sm font-medium text-plum/60" style={{ ["--d" as string]: "280ms" }}>
            Free to start · No credit card · Ready in 2 minutes
          </p>
        </div>

        {/* hero scene */}
        <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
          <PartyHat className="bob absolute -top-12 -left-6 z-20 w-24 sm:w-28" style={{ ["--r" as string]: "-14deg", ["--t" as string]: "6s" }} />
          <Balloon color="#7B61FF" className="bob absolute -top-10 right-6 z-0 w-14 sm:w-16" style={{ ["--t" as string]: "5.5s", ["--d" as string]: "300ms" }} />
          <Balloon color="#06D6A0" className="bob absolute -top-4 right-24 z-0 w-12 sm:w-14" style={{ ["--t" as string]: "4.6s", ["--d" as string]: "800ms" }} />
          <Balloon color="#FF4D6D" className="bob absolute top-8 -right-4 z-30 w-14 sm:w-16" style={{ ["--t" as string]: "6.2s", ["--d" as string]: "100ms" }} />
          <Star className="bob absolute bottom-24 -left-6 z-30 size-10" style={{ ["--t" as string]: "4s" }} />

          <div className="pop-in toon-card relative z-10 bg-white p-5 sm:p-6" style={{ ["--d" as string]: "200ms" }}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">Petter&apos;s party</h2>
              <span className="rounded-full border-2 border-plum bg-mint px-3 py-0.5 text-xs font-bold">On track</span>
            </div>

            <div className="mt-4 flex items-center gap-4 rounded-2xl border-2 border-plum bg-gradient-to-br from-coral/90 to-sun p-4">
              <div className="rounded-xl border-2 border-plum bg-cream px-4 py-2 text-center shadow-[3px_3px_0_#29243B]">
                <div className="text-[11px] font-bold tracking-widest text-coral uppercase">Dec</div>
                <div className="font-display text-3xl leading-none font-bold">19</div>
              </div>
              <div>
                <div className="font-display text-3xl leading-none font-bold text-white [text-shadow:2px_2px_0_#29243B]">20 days</div>
                <div className="text-sm font-semibold text-plum">left until the party</div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border-2 border-plum bg-cream p-3 text-center">
                <div className="text-xs font-semibold text-plum/70">To-do</div>
                <div className="font-display text-4xl font-bold">15</div>
              </div>
              <div className="rounded-2xl border-2 border-plum bg-cream p-3 text-center">
                <div className="text-xs font-semibold text-plum/70">Guests</div>
                <div className="font-display text-4xl font-bold">232</div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <BudgetBar label="Planned" value="$2,365" pct={14} color="bg-sun" delay={500} />
              <BudgetBar label="Expenses" value="$23,948" pct={42} color="bg-coral" delay={650} />
              <BudgetBar label="Available" value="$39,122" pct={78} color="bg-mint" delay={800} />
            </div>
          </div>

          <div className="absolute -right-2 -bottom-8 z-20 rotate-3 sm:-right-6">
            <div
              className="pop-in toon-card toon-lift flex items-center gap-3 bg-sun px-4 py-3"
              style={{ ["--d" as string]: "450ms" }}
            >
              <Gift className="size-10" />
              <div className="text-sm leading-tight font-semibold">
                Gift list<br />
                <span className="font-bold text-coral">ready to share</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="-rotate-1 border-y-[2.5px] border-plum bg-grape py-4 text-white" aria-hidden>
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center gap-8 pr-8">
              {OCCASIONS.map((o) => (
                <span key={o} className="flex items-center gap-8 font-display text-2xl font-semibold whitespace-nowrap">
                  {o}
                  <Sparkle className="size-6 shrink-0" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* FEATURES */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-24">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <h2 className="font-display text-4xl font-bold sm:text-5xl">Everything for the big day, in one place</h2>
          <p className="mt-4 text-lg text-plum/75">No more spreadsheets, sticky notes and 200-message group chats.</p>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-6">
          <Reveal className="md:col-span-3">
            <div className="toon-card toon-lift h-full bg-white p-6">
              <div className="mb-1 flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl border-2 border-plum bg-mint text-lg">✓</span>
                <h3 className="font-display text-2xl font-bold">To-dos that nudge you</h3>
              </div>
              <p className="mb-5 text-plum/75">Dated tasks, never forgotten. Try it:</p>
              <Checklist />
            </div>
          </Reveal>

          <Reveal className="md:col-span-3" delay={70}>
            <div className="toon-card toon-lift h-full bg-mint/30 p-6">
              <div className="mb-1 flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl border-2 border-plum bg-sun text-lg font-bold">$</span>
                <h3 className="font-display text-2xl font-bold">A budget you can see</h3>
              </div>
              <p className="mb-6 text-plum/75">Planned vs. spent vs. left, updated as you go.</p>
              <div className="flex flex-col gap-4 rounded-2xl border-2 border-plum bg-white p-4">
                <BudgetBar label="Planned" value="$2,365" pct={14} color="bg-sun" delay={200} />
                <BudgetBar label="Expenses" value="$23,948" pct={42} color="bg-coral" delay={350} />
                <BudgetBar label="Available" value="$39,122" pct={78} color="bg-mint" delay={500} />
              </div>
            </div>
          </Reveal>

          <Reveal className="md:col-span-2" delay={40}>
            <div className="toon-card toon-lift h-full bg-grape p-6 text-white">
              <h3 className="font-display text-2xl font-bold">Guest list</h3>
              <div className="mt-4 font-display text-7xl leading-none font-bold [text-shadow:3px_3px_0_#29243B]">232</div>
              <p className="mt-2 mb-4 font-medium text-white/90">invited, and counting</p>
              <span className="inline-block rounded-full border-2 border-plum bg-sun px-3 py-1 text-xs font-bold text-plum">
                35 CONFIRMED
              </span>
            </div>
          </Reveal>

          <Reveal className="md:col-span-4" delay={110}>
            <div className="toon-card toon-lift h-full bg-sun/40 p-6">
              <h3 className="font-display text-2xl font-bold">Find suppliers you&apos;ll love</h3>
              <p className="mt-1 mb-5 text-plum/75">Cakes, catering, balloons and more, all in one list.</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { n: "Cake from Heaven", i: <Cake className="size-12" />, c: "bg-[#D9D0FF]" },
                  { n: "Ellen Cupcakes", i: <Cupcake className="size-12" />, c: "bg-[#FFD3E0]" },
                  { n: "Sushi Premium", i: <Sushi className="size-12" />, c: "bg-[#CDEBFF]" },
                  { n: "Party Gelato", i: <IceCream className="size-12" />, c: "bg-[#D4F3C2]" },
                ].map((s) => (
                  <div key={s.n} className="rounded-2xl border-2 border-plum bg-white p-2 text-center transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]">
                    <div className={`mb-2 grid h-16 place-items-center rounded-xl ${s.c}`}>{s.i}</div>
                    <div className="text-xs font-semibold">{s.n}</div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="border-y-[2.5px] border-plum bg-sun/60 py-24">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="font-display text-4xl font-bold sm:text-5xl">From idea to confetti in 3 steps</h2>
          </Reveal>
          <div className="grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 80}>
                <div className="toon-card toon-lift relative h-full bg-white p-7 pt-10" style={{ ["--tilt" as string]: i === 1 ? "1deg" : "-1deg" }}>
                  <div className={`absolute -top-6 left-6 grid size-12 place-items-center rounded-full border-[2.5px] border-plum font-display text-2xl font-bold shadow-[3px_3px_0_#29243B] ${s.color} ${s.n === "3" ? "text-white" : ""}`}>
                    {s.n}
                  </div>
                  <h3 className="font-display text-2xl font-bold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-plum/75">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="start" className="mx-auto max-w-6xl px-5 py-24">
        <Reveal>
          <div className="toon-card relative overflow-hidden bg-coral p-10 text-center text-white sm:p-16">
            <Balloon color="#FFD166" className="bob absolute top-6 left-6 hidden w-14 sm:block" style={{ ["--t" as string]: "5s" }} />
            <Balloon color="#7B61FF" className="bob absolute right-8 bottom-4 hidden w-16 sm:block" style={{ ["--t" as string]: "6s", ["--d" as string]: "400ms" }} />
            <Star className="bob absolute top-10 right-24 hidden size-10 sm:block" style={{ ["--t" as string]: "4s" }} />
            <h2 className="mx-auto max-w-2xl font-display text-4xl leading-tight font-bold [text-shadow:3px_3px_0_#29243B] sm:text-6xl">
              Ready to make it unforgettable?
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-lg font-medium text-white/95">
              Start your first plan for free. Your guests will think you hired a pro.
            </p>
            <Link href="/signup" className="toon-btn mt-9 bg-sun">
              Start planning for free <span aria-hidden>🎉</span>
            </Link>
          </div>
        </Reveal>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 pb-10 text-sm font-medium text-plum/70 sm:flex-row">
        <Logo />
        <p>Made with confetti · © {new Date().getFullYear()} PartyPlanner</p>
      </footer>
    </main>
  )
}
