"use client"

import { CheckCircle2, X } from "lucide-react"
import * as React from "react"

import { money } from "@/components/planner/ui"
import type { MockEvent, Vendor, VendorPackage } from "@/modules/services/types"
import { prettyDate } from "./event-picker"

export type RequestMode = "quote" | "book"

export function RequestDialog({ vendor, pkg, event, hasEvent, mode, onClose }: { vendor: Vendor; pkg: VendorPackage; event: MockEvent; hasEvent: boolean; mode: RequestMode | null; onClose: () => void }) {
  const ref = React.useRef<HTMLDialogElement>(null)
  const [message, setMessage] = React.useState("")
  const [sent, setSent] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const d = ref.current
    if (!d) return
    if (mode && !d.open) d.showModal()
    if (!mode && d.open) d.close()
  }, [mode])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: mode === "book" ? "booking" : "quote",
          vendorId: vendor.id,
          packageId: pkg.id,
          ...(hasEvent ? { eventId: event.id } : { eventDate: event.date, guestCount: event.guests }),
          message: message.trim() || undefined,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? "Could not send your request")
      setSent(json.reference)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your request")
    } finally {
      setBusy(false)
    }
  }

  const close = () => { onClose(); setTimeout(() => { setSent(null); setMessage(""); setError(null) }, 250) }
  const book = mode === "book"

  return (
    <dialog ref={ref} className="toon-dialog" aria-labelledby="req-title" onClose={close} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="req-title" className="font-display text-3xl leading-tight font-bold">{sent ? (book ? "Booking requested" : "Quote requested") : book ? `Book for ${event.name}` : "Request a quote"}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90 hover:bg-plum/10"><X className="size-6" aria-hidden /></button>
        </div>

        {sent ? (
          <div className="step-in mt-6 flex flex-col items-center gap-3 text-center">
            <CheckCircle2 className="size-14 text-[#05936F]" aria-hidden />
            <p className="text-plum/80">{vendor.name} will reply {vendor.responseTime.toLowerCase()}. We&apos;ll notify you here.</p>
            <p className="rounded-full border-2 border-plum bg-sun px-4 py-1 font-mono text-sm font-bold">{sent}</p>
            <button type="button" onClick={() => ref.current?.close()} className="toon-btn mt-2 bg-coral">Done</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            <dl className="toon-card !rounded-2xl !shadow-[3px_3px_0_#29243B] bg-white p-4 text-sm font-medium">
              <div className="flex justify-between gap-3"><dt className="text-plum/65">Vendor</dt><dd className="font-bold">{vendor.name}</dd></div>
              <div className="mt-1.5 flex justify-between gap-3"><dt className="text-plum/65">Package</dt><dd className="font-bold">{pkg.name}</dd></div>
              <div className="mt-1.5 flex justify-between gap-3"><dt className="text-plum/65">Event</dt><dd className="text-right font-bold">{event.name}<br /><span className="font-medium text-plum/70">{prettyDate(event.date)}</span></dd></div>
              <div className="mt-2 flex items-baseline justify-between border-t-2 border-plum/15 pt-2"><dt className="font-semibold">{book ? "Estimated price" : "Starting at"}</dt><dd className="font-display text-2xl font-bold">{money(pkg.price)}</dd></div>
            </dl>
            <div>
              <label htmlFor="req-msg" className="mb-1.5 block text-sm font-semibold">{book ? "Anything the vendor should know? (optional)" : "What do you need?"}</label>
              <textarea id="req-msg" rows={4} required={!book} value={message} onChange={(e) => setMessage(e.target.value)} className="toon-input resize-none" placeholder={`${event.guests} guests, ${event.type.toLowerCase()}. Tell ${vendor.name.split(" ")[0]} about your plans…`} />
            </div>
            {error && <p role="alert" className="text-sm font-semibold text-coral">{error}</p>}
            <button type="submit" disabled={busy} className="toon-btn w-full bg-coral">{busy ? "Sending…" : book ? "Send booking request" : "Send quote request"}</button>
            <p className="text-center text-xs font-medium text-plum/60">{book ? "You won't be charged yet. The vendor confirms first." : "Free and no obligation."}</p>
          </form>
        )}
      </div>
    </dialog>
  )
}
