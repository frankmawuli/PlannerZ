import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Balloon, Gift, PartyHat } from "@/components/landing/art"

const SECTIONS: Record<string, { title: string; blurb: string }> = {
  payments: { title: "Payments", blurb: "Track deposits and supplier invoices." },
  notifications: { title: "Notifications", blurb: "Reminders and updates about your events." },
  settings: { title: "Settings", blurb: "Your profile, currency and preferences." },
  "help-support": { title: "Help & Support", blurb: "Guides, answers and a human when you need one." },
}

export function generateStaticParams() {
  return Object.keys(SECTIONS).map((section) => ({ section }))
}

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const s = SECTIONS[(await params).section]
  return { title: s ? `${s.title} · PartyPlanner` : "PartyPlanner" }
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const section = SECTIONS[(await params).section]
  if (!section) notFound()

  return (
    <main className="mx-auto flex min-h-[70svh] max-w-3xl flex-col items-center justify-center px-5 py-16 text-center">
      <div className="relative mb-8">
        <PartyHat className="bob w-24" style={{ ["--r" as string]: "-8deg" }} />
        <Balloon color="#FF4D6D" className="bob absolute -top-4 -right-16 w-12" style={{ ["--t" as string]: "5s" }} />
        <Gift className="bob absolute -bottom-2 -left-16 w-14" style={{ ["--t" as string]: "4.5s" }} />
      </div>
      <h1 className="pop-in font-display text-5xl font-bold">{section.title}</h1>
      <p className="pop-in mt-3 max-w-md text-lg text-plum/75" style={{ ["--d" as string]: "60ms" }}>
        {section.blurb}
      </p>
      <p className="pop-in toon-card mt-8 bg-sun !px-5 !py-2 !text-sm font-semibold !shadow-[3px_3px_0_#29243B]" style={{ ["--d" as string]: "120ms" }}>
        Coming soon
      </p>
      <Link href="/dashboard" className="toon-btn pop-in mt-8 bg-white" style={{ ["--d" as string]: "180ms" }}>
        Back to dashboard
      </Link>
    </main>
  )
}
