"use client"

import { Heart, MapPin, Star } from "lucide-react"
import Link from "next/link"

import { CATEGORY_INFO, type Vendor } from "@/modules/services/types"
import { money } from "@/components/planner/ui"
import { VendorArt } from "./vendor-art"

export function HeartButton({ saved, onToggle, name, className = "" }: { saved: boolean; onToggle: () => void; name: string; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from shortlist` : `Add ${name} to shortlist`}
      onClick={onToggle}
      className={`heart grid size-11 place-items-center rounded-full border-[2.5px] border-plum bg-white shadow-[0_3px_0_#29243B] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90 ${className}`}
    >
      <Heart className={`size-5 transition-colors duration-150 ${saved ? "fill-coral text-coral" : "text-plum"}`} strokeWidth={2.5} aria-hidden />
    </button>
  )
}

export function VendorCard({ vendor, saved, onToggle, eventDate, reason, className = "" }: { vendor: Vendor; saved: boolean; onToggle: () => void; eventDate: string; reason?: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <Link href={`/explore-services/${vendor.id}`} className="toon-card toon-lift flex h-full flex-col overflow-hidden bg-white">
        <VendorArt category={vendor.category} variant={vendor.gallery[0]} className="h-40 border-b-[2.5px] border-plum" />
        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="rounded-full border-2 border-plum px-2.5 py-0.5" style={{ background: CATEGORY_INFO[vendor.category].tint }}>{CATEGORY_INFO[vendor.category].label}</span>
            <span className="flex items-center gap-1"><Star className="size-3.5 fill-sun text-plum" strokeWidth={2.5} aria-hidden />{vendor.rating.toFixed(1)} <span className="font-medium text-plum/60">({vendor.reviewCount})</span></span>
          </div>
          <h3 className="font-display text-xl leading-tight font-bold">{vendor.name}</h3>
          <p className="flex items-center gap-1 text-sm font-medium text-plum/70"><MapPin className="size-3.5" aria-hidden />{vendor.location}</p>
          {reason && <p className="text-xs font-semibold text-grape">{reason}</p>}
          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <p className="text-sm font-medium text-plum/70">From <span className="font-display text-xl font-bold text-plum">{money(vendor.startingPrice)}</span></p>
          </div>
        </div>
      </Link>
      <HeartButton saved={saved} onToggle={onToggle} name={vendor.name} className="absolute top-3 right-3" />
    </div>
  )
}
