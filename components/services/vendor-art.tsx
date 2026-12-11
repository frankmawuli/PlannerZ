import { Balloon, Cake } from "@/components/landing/art"
import { CATEGORY_INFO, type VendorCategory } from "@/modules/services/types"

const S = "#29243B"
const sw = { stroke: S, strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round", fill: "none" } as const

function Icon({ category }: { category: VendorCategory }) {
  switch (category) {
    case "catering":
      return (
        <svg viewBox="0 0 80 80" aria-hidden className="size-full">
          <path d="M10 56h60" {...sw} /><path d="M14 56c0-18 12-28 26-28s26 10 26 28Z" {...sw} fill="#fff" /><circle cx="40" cy="24" r="4" {...sw} fill="#FFD166" /><path d="M24 44c2-6 6-9 10-10" {...sw} stroke="#FF4D6D" />
        </svg>
      )
    case "dj":
      return (
        <svg viewBox="0 0 80 80" aria-hidden className="size-full">
          <circle cx="38" cy="42" r="26" {...sw} fill="#29243B" /><circle cx="38" cy="42" r="16" {...sw} stroke="#fff" strokeWidth="2" /><circle cx="38" cy="42" r="8" {...sw} fill="#FF4D6D" /><path d="M62 12l10 24" {...sw} /><circle cx="62" cy="12" r="4" {...sw} fill="#FFD166" />
        </svg>
      )
    case "decor":
      return <Balloon color="#FF4D6D" className="size-full" />
    case "venue":
      return (
        <svg viewBox="0 0 80 80" aria-hidden className="size-full">
          <path d="M8 70h64" {...sw} /><path d="M14 70V36L40 16l26 20v34" {...sw} fill="#fff" /><path d="M32 70V48a8 8 0 0 1 16 0v22" {...sw} fill="#FFD166" /><path d="M40 16V6l10 4-10 4" {...sw} fill="#FF4D6D" />
        </svg>
      )
    case "photography":
      return (
        <svg viewBox="0 0 80 80" aria-hidden className="size-full">
          <rect x="8" y="22" width="64" height="44" rx="10" {...sw} fill="#fff" /><path d="M26 22l4-8h20l4 8" {...sw} fill="#FFD166" /><circle cx="40" cy="44" r="14" {...sw} fill="#7B61FF" /><circle cx="40" cy="44" r="6" {...sw} stroke="#fff" strokeWidth="2.5" /><circle cx="62" cy="31" r="2.5" fill={S} />
        </svg>
      )
    case "cake":
      return <Cake className="size-full" />
  }
}

const PATTERNS = [
  "radial-gradient(rgba(41,36,59,0.14) 2px, transparent 2px) 0 0/18px 18px",
  "repeating-linear-gradient(135deg, rgba(255,255,255,0.45) 0 10px, transparent 10px 20px)",
  "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.6) 0 22%, transparent 23%), radial-gradient(circle at 85% 80%, rgba(255,255,255,0.5) 0 18%, transparent 19%)",
  "repeating-linear-gradient(0deg, rgba(41,36,59,0.08) 0 2px, transparent 2px 14px)",
  "radial-gradient(rgba(255,255,255,0.7) 2.5px, transparent 2.5px) 0 0/22px 22px",
  "repeating-linear-gradient(45deg, rgba(41,36,59,0.07) 0 8px, transparent 8px 16px)",
  "linear-gradient(135deg, rgba(255,255,255,0.5) 0 30%, transparent 30%)",
]
const TINTS = [0, 1, 2, 3, 4, 5, 6]

/** Placeholder "photo": a tinted, patterned tile with a category illustration. Swap for real <Image> when vendors upload photos. */
export function VendorArt({ category, variant = 0, className = "", iconClass = "size-1/2" }: { category: VendorCategory; variant?: number; className?: string; iconClass?: string }) {
  const tint = CATEGORY_INFO[category].tint
  const shift = ["#FFC2CF", "#D9D0FF", "#FFE9A8", "#C4F5E6", "#CDEBFF", "#FFD3E0", "#FFF1C2"][TINTS[variant % 7]]
  return (
    <div className={`relative grid place-items-center overflow-hidden ${className}`} style={{ background: `${PATTERNS[variant % 7]}, ${variant % 2 ? shift : tint}` }}>
      <div className={`${iconClass} drop-shadow-[3px_3px_0_rgba(41,36,59,0.25)]`} style={{ transform: `rotate(${(variant % 3 - 1) * 5}deg)` }}>
        <Icon category={category} />
      </div>
    </div>
  )
}
