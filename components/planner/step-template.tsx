"use client"

import { Check } from "lucide-react"

import { TEMPLATES } from "@/modules/planner/templates"
import { Balloon, Cake, Cupcake, Gift, IceCream, PartyHat, Star } from "@/components/landing/art"
import { money } from "./ui"

const ICONS: Record<string, React.ReactNode> = {
  birthday: <Cake className="size-14" />,
  wedding: <Gift className="size-14" />,
  "baby-shower": <Cupcake className="size-14" />,
  corporate: <Star className="size-14" />,
  graduation: <PartyHat className="size-14" />,
  kids: <IceCream className="size-14" />,
  custom: <Balloon color="#FF4D6D" className="size-14" />,
}

export function StepTemplate({ value, onSelect }: { value: string; onSelect: (id: string) => void }) {
  return (
    <div>
      <h2 className="font-display text-3xl font-bold">What are we celebrating?</h2>
      <p className="mt-1 mb-6 text-plum/70">Pick a template to start with smart defaults, or build your own from scratch.</p>
      <div role="radiogroup" aria-label="Party template" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t, i) => {
          const selected = value === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(t.id)}
              className={`pop-in toon-card toon-lift relative flex flex-col gap-3 p-5 text-left transition-[transform,box-shadow,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] ${
                selected ? "-translate-y-1 !shadow-[8px_8px_0_#7B61FF] ring-4 ring-grape/40" : ""
              }`}
              style={{ background: selected ? "#fff" : "#FFFDF9", ["--d" as string]: `${i * 40}ms` }}
            >
              <span
                className={`absolute top-4 right-4 grid size-7 place-items-center rounded-full border-2 border-plum bg-grape text-white transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${selected ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}
                aria-hidden
              >
                <Check className="size-4" strokeWidth={3.4} />
              </span>
              <span className="grid h-24 place-items-center rounded-2xl border-2 border-plum" style={{ background: t.color }}>
                {ICONS[t.id]}
              </span>
              <span>
                <span className="block font-display text-xl font-bold">{t.name}</span>
                <span className="block text-sm text-plum/70">{t.blurb}</span>
              </span>
              {t.id !== "custom" && (
                <span className="mt-auto flex flex-wrap gap-1.5 text-xs font-semibold">
                  <span className="rounded-full bg-plum/[0.07] px-2.5 py-1">{t.guests} guests</span>
                  <span className="rounded-full bg-plum/[0.07] px-2.5 py-1">~{money(t.budget)}</span>
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
