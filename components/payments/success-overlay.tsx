"use client"

import * as React from "react"

const CONFETTI = ["bg-coral", "bg-sun", "bg-mint", "bg-plum"]

/** Full-screen "payment successful" celebration: pop-in card, drawn checkmark, confetti burst. Auto-dismisses. */
export function SuccessOverlay({ reference, onDone }: { reference: string; onDone: () => void }) {
  React.useEffect(() => {
    const t = setTimeout(onDone, 3600)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDone()
    window.addEventListener("keydown", onKey)
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey) }
  }, [onDone])

  return (
    <div role="dialog" aria-modal="true" aria-label="Payment successful" onClick={onDone} className="ps-backdrop fixed inset-0 z-50 flex items-center justify-center bg-plum/60 p-5">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={`ps-confetti absolute left-1/2 top-1/2 h-3 w-2 rounded-sm ${CONFETTI[i % CONFETTI.length]}`}
          style={{ "--a": `${(i / 28) * 360}deg`, "--d": `${140 + (i % 5) * 45}px`, animationDelay: `${0.35 + (i % 4) * 0.04}s` } as React.CSSProperties}
        />
      ))}
      <div className="ps-card toon-card relative w-full max-w-sm bg-cream p-8 text-center">
        <svg viewBox="0 0 52 52" className="mx-auto size-24" aria-hidden>
          <circle className="ps-circle" cx="26" cy="26" r="23" fill="none" strokeWidth="3.5" />
          <path className="ps-check" d="M15 27l8 8 15-17" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h2 className="mt-4 font-display text-3xl font-bold">Payment successful!</h2>
        <p className="mt-2 text-plum/75">Thank you. Your booking is confirmed.</p>
        <p className="mt-3 font-mono text-xs text-plum/60">{reference}</p>
        <button type="button" autoFocus onClick={onDone} className="toon-btn mt-6 bg-mint !px-5 !py-2 text-sm">Continue</button>
      </div>
    </div>
  )
}
