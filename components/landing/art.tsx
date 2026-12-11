import type { SVGProps } from "react"

const S = "#29243B"
const sw = { stroke: S, strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const

export function PartyHat(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 150" fill="none" aria-hidden {...props}>
      <path d="M60 22 L102 136 Q60 152 18 136 Z" fill="#7B61FF" {...sw} />
      <path d="M44 66 L76 66 L84 88 L36 88 Z" fill="#FF4D6D" {...sw} />
      <path d="M30 112 L90 112 L96 130 L24 130 Z" fill="#FFD166" {...sw} />
      <circle cx="60" cy="18" r="13" fill="#FFD166" {...sw} />
      <circle cx="60" cy="18" r="4" fill="#FF4D6D" stroke={S} strokeWidth="2" />
    </svg>
  )
}

export function Balloon({ color = "#FF4D6D", ...props }: SVGProps<SVGSVGElement> & { color?: string }) {
  return (
    <svg viewBox="0 0 80 140" fill="none" aria-hidden {...props}>
      <path d="M40 4C16 4 6 24 8 42c2 22 20 38 32 42 12-4 30-20 32-42C74 24 64 4 40 4Z" fill={color} {...sw} />
      <path d="M36 84l4 8 4-8Z" fill={color} {...sw} />
      <path d="M40 92c-8 14 8 22 0 46" {...sw} strokeWidth="2.5" />
      <path d="M22 22c4-6 10-9 16-9" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}

export function Star(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden {...props}>
      <path d="M20 3l4.6 11.4L37 16l-9.4 8 3 12.4L20 29.4 9.4 36.4l3-12.4L3 16l12.4-1.6Z" fill="#FFD166" {...sw} strokeWidth="2.5" />
    </svg>
  )
}

export function Squiggle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 80 30" fill="none" aria-hidden {...props}>
      <path d="M4 20c8-16 14-16 20 0s12 16 20 0 14-16 22 0" stroke="#06D6A0" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

export function Gift(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden {...props}>
      <rect x="10" y="32" width="60" height="42" rx="6" fill="#06D6A0" {...sw} />
      <rect x="6" y="22" width="68" height="16" rx="5" fill="#FFD166" {...sw} />
      <path d="M40 22v52" {...sw} />
      <path d="M40 22c-8-16-24-12-20-4s20 4 20 4Zm0 0c8-16 24-12 20-4s-20 4-20 4Z" fill="#FF4D6D" {...sw} />
    </svg>
  )
}

export function Cake(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden {...props}>
      <path d="M8 24l40-8 8 30-40 8Z" fill="#fff" {...sw} />
      <path d="M8 24l40-8 3 10-40 8Z" fill="#FF4D6D" {...sw} />
      <circle cx="46" cy="10" r="5" fill="#FF4D6D" {...sw} />
    </svg>
  )
}

export function Cupcake(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden {...props}>
      <path d="M14 34h36l-5 24H19Z" fill="#7B61FF" {...sw} />
      <path d="M10 34c-2-12 8-14 12-14 2-8 18-8 20 0 6 0 14 4 12 14Z" fill="#FFD166" {...sw} />
      <circle cx="32" cy="12" r="4" fill="#FF4D6D" {...sw} />
    </svg>
  )
}

export function IceCream(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden {...props}>
      <path d="M20 30l12 30 12-30Z" fill="#FFD166" {...sw} />
      <path d="M16 30c-4-14 8-24 16-24s20 10 16 24Z" fill="#06D6A0" {...sw} />
    </svg>
  )
}

export function Sushi(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden {...props}>
      <rect x="8" y="30" width="48" height="22" rx="11" fill="#fff" {...sw} />
      <path d="M6 30c4-14 48-14 52 0Z" fill="#FF4D6D" {...sw} />
      <path d="M20 26l-2 6M32 24v8M44 26l2 6" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function Sparkle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="#FF4D6D" aria-hidden {...props}>
      <path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6Z" stroke={S} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
      <PartyHat className="size-9 -rotate-12" />
      PartyPlanner
    </span>
  )
}
