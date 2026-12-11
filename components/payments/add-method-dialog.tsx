"use client"

import { X } from "lucide-react"
import * as React from "react"

import { NETWORKS, type MomoNetwork, type PaymentMethod } from "@/modules/payments/types"

type Kind = "momo" | "card"

export function AddMethodDialog({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (m: PaymentMethod) => void }) {
  const ref = React.useRef<HTMLDialogElement>(null)
  const [kind, setKind] = React.useState<Kind>("momo")
  const [network, setNetwork] = React.useState<MomoNetwork>("mtn")
  const [number, setNumber] = React.useState("")
  const [holder, setHolder] = React.useState("")
  const [card, setCard] = React.useState("")
  const [expiry, setExpiry] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const reset = () => { setNumber(""); setHolder(""); setCard(""); setExpiry(""); setError(null); setBusy(false) }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const digits = (kind === "momo" ? number : card).replace(/\D/g, "")
    if (kind === "momo" && !/^0\d{9}$/.test(digits)) return setError("Enter a 10-digit number starting with 0, like 024 123 4567.")
    if (kind === "card" && digits.length < 13) return setError("That card number looks too short.")
    if (kind === "card" && !/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return setError("Use the expiry format MM/YY.")
    if (!holder.trim()) return setError("Add the name on the account.")
    setError(null)
    setBusy(true)
    // DEV MOCK: the real version tokenises the card / verifies the MoMo number with the provider.
    await new Promise((r) => setTimeout(r, 600))
    const id = `pm-${Date.now()}`
    onAdd(
      kind === "momo"
        ? { id, kind, network, number: number.trim(), holder: holder.trim(), isDefault: false }
        : { id, kind, brand: digits.startsWith("5") ? "Mastercard" : "Visa", last4: digits.slice(-4), expiry, holder: holder.trim(), isDefault: false },
    )
    ref.current?.close()
  }

  return (
    <dialog ref={ref} className="toon-dialog" aria-labelledby="pm-title" onClose={() => { onClose(); setTimeout(reset, 250) }} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="pm-title" className="font-display text-3xl leading-tight font-bold">Add a payment method</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90 hover:bg-plum/10"><X className="size-6" aria-hidden /></button>
        </div>

        <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-2">
          {([["momo", "Mobile money"], ["card", "Card"]] as const).map(([k, label]) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => { setKind(k); setError(null) }} className={`rounded-2xl border-[2.5px] border-plum px-4 py-2.5 text-sm font-bold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] ${kind === k ? "bg-sun shadow-[3px_3px_0_#29243B]" : "bg-white"}`}>{label}</button>
          ))}
        </div>

        {kind === "momo" ? (
          <>
            <div role="radiogroup" aria-label="Network" className="flex flex-wrap gap-2">
              {(Object.keys(NETWORKS) as MomoNetwork[]).map((n) => (
                <button key={n} type="button" role="radio" aria-checked={network === n} onClick={() => setNetwork(n)} className={`flex items-center gap-2 rounded-full border-2 border-plum px-3 py-1.5 text-sm font-semibold transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] ${network === n ? "bg-plum text-cream" : "bg-white"}`}>
                  <span className="size-3 rounded-full border-2 border-plum" style={{ background: NETWORKS[n].color }} aria-hidden />{NETWORKS[n].label}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="pm-number" className="mb-1.5 block text-sm font-semibold">Mobile money number</label>
              <input id="pm-number" inputMode="tel" autoComplete="tel" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="024 123 4567" className="toon-input" aria-invalid={!!error && !number.trim()} />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-3">
              <label htmlFor="pm-card" className="mb-1.5 block text-sm font-semibold">Card number</label>
              <input id="pm-card" inputMode="numeric" autoComplete="cc-number" value={card} onChange={(e) => setCard(e.target.value)} placeholder="4242 4242 4242 4242" className="toon-input" />
            </div>
            <div className="col-span-3 sm:col-span-1">
              <label htmlFor="pm-exp" className="mb-1.5 block text-sm font-semibold">Expiry</label>
              <input id="pm-exp" inputMode="numeric" autoComplete="cc-exp" value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="MM/YY" className="toon-input" />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="pm-holder" className="mb-1.5 block text-sm font-semibold">Name on account</label>
          <input id="pm-holder" autoComplete="name" value={holder} onChange={(e) => setHolder(e.target.value)} className="toon-input" />
        </div>

        {error && <div className="field-error"><p role="alert" className="text-sm font-semibold text-[#C21F3F]">{error}</p></div>}
        <button type="submit" aria-disabled={busy} className="toon-btn w-full bg-coral">{busy ? "Saving…" : "Save payment method"}</button>
        <p className="text-center text-xs font-medium text-plum/60">Dev mode: nothing is stored or verified.</p>
      </form>
    </dialog>
  )
}
