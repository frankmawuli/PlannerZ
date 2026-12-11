import Link from "next/link"

import { Balloon, Cupcake, Gift, Logo, Sparkle, Squiggle, Star } from "@/components/landing/art"

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <main className="landing grid min-h-svh lg:grid-cols-[0.9fr_1.1fr]">
      {/* art side */}
      <aside className="relative hidden overflow-hidden border-r-[2.5px] border-plum bg-grape lg:block">
        <div className="absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,0.18)_2px,transparent_2px)] [background-size:28px_28px]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link href="/" aria-label="PartyPlanner home" className="w-fit rounded-md [&_span]:text-white">
            <Logo />
          </Link>

          <div className="relative">
            <Balloon color="#FF4D6D" className="bob absolute -top-44 right-6 w-20" style={{ ["--t" as string]: "5.5s" }} />
            <Balloon color="#FFD166" className="bob absolute -top-32 right-32 w-14" style={{ ["--t" as string]: "4.8s", ["--d" as string]: "500ms" }} />
            <Star className="bob absolute -top-16 left-64 size-10" style={{ ["--t" as string]: "4s" }} />
            <h2 className="font-display text-6xl leading-[1.02] font-bold [text-shadow:4px_4px_0_#29243B]">
              Your next party starts{" "}
              <span className="relative inline-block text-sun">
                here
                <Squiggle className="absolute -bottom-3 left-0 h-4 w-full" />
              </span>
              .
            </h2>
            <p className="mt-6 max-w-sm text-lg font-medium text-white/90">
              Plan the budget, guests and every little detail without the headache.
            </p>

            <div className="toon-card mt-10 flex w-fit rotate-[-2deg] items-center gap-4 bg-white p-4 pr-6 text-plum">
              <Gift className="size-12" />
              <div>
                <div className="font-display text-2xl leading-none font-bold">20 days left</div>
                <div className="mt-1 text-sm font-semibold text-plum/70">232 guests · 15 to-dos</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm font-semibold text-white/90">
            <Cupcake className="size-9" /> <Sparkle className="size-5" /> Planned with confetti
          </div>
        </div>
      </aside>

      {/* form side */}
      <section className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/" aria-label="PartyPlanner home" className="rounded-md">
            <Logo />
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="pop-in font-display text-4xl font-bold sm:text-5xl" style={{ ["--d" as string]: "0ms" }}>
            {title}
          </h1>
          <p className="pop-in mt-2 mb-8 text-plum/70" style={{ ["--d" as string]: "50ms" }}>
            {subtitle}
          </p>
          {children}
          <p className="pop-in mt-8 text-center font-medium text-plum/75" style={{ ["--d" as string]: "330ms" }}>
            {footer}
          </p>
        </div>
      </section>
    </main>
  )
}
