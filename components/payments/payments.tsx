"use client"

import Link from "next/link"
import { CheckCircle2, Clock, CreditCard, Download, Plus, RotateCcw, Smartphone, Star, Trash2 } from "lucide-react"
import * as React from "react"

import { money } from "@/components/planner/ui"
import { useRouter } from "next/navigation"
import { NETWORKS, type PaymentMethod, type PaymentStatus, type Transaction } from "@/modules/payments/types"
import { downloadReceipt } from "./receipt"
import { SuccessOverlay } from "./success-overlay"

const EASE = "ease-[cubic-bezier(0.23,1,0.32,1)]"
const STATUS: Record<PaymentStatus, { label: string; cls: string; Icon: typeof Clock }> = {
  paid: { label: "Paid", cls: "bg-mint", Icon: CheckCircle2 },
  pending: { label: "Pending", cls: "bg-sun", Icon: Clock },
  failed: { label: "Failed", cls: "bg-coral", Icon: Clock },
  refunded: { label: "Refunded", cls: "bg-white", Icon: RotateCcw },
}
const FILTERS: ("all" | PaymentStatus)[] = ["all", "paid", "pending", "failed", "refunded"]

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })

export function Payments({ transactions, methods: initialMethods, banner }: { transactions: Transaction[]; methods: PaymentMethod[]; banner: { status: string; reference: string } | null }) {
  const router = useRouter()
  const [methods, setMethods] = React.useState<PaymentMethod[]>(initialMethods)
  const [filter, setFilter] = React.useState<"all" | PaymentStatus>("all")
  const [confirmId, setConfirmId] = React.useState<string | null>(null)
  const [downloaded, setDownloaded] = React.useState<string | null>(null)
  const [celebrate, setCelebrate] = React.useState(banner?.status === "paid")
  const dismiss = React.useCallback(() => {
    setCelebrate(false)
    router.replace("/payments", { scroll: false }) // drop ?status&ref so a refresh doesn't replay it
  }, [router])

  const total = (s: PaymentStatus) => transactions.filter((t) => t.status === s).reduce((n, t) => n + t.amount, 0)
  const shown = filter === "all" ? transactions : transactions.filter((t) => t.status === filter)
  const count = (f: "all" | PaymentStatus) => (f === "all" ? transactions.length : transactions.filter((t) => t.status === f).length)

  const setDefault = async (id: string) => {
    const prev = methods
    setMethods((m) => m.map((x) => ({ ...x, isDefault: x.id === id })))
    const res = await fetch(`/api/payment-methods/${id}/default`, { method: "POST" })
    if (!res.ok) setMethods(prev)
  }
  const remove = async (id: string) => {
    const prev = methods
    setMethods((m) => {
      const rest = m.filter((x) => x.id !== id)
      return rest.length && !rest.some((x) => x.isDefault) ? rest.map((x, i) => ({ ...x, isDefault: i === 0 })) : rest
    })
    setConfirmId(null)
    const res = await fetch(`/api/payment-methods/${id}`, { method: "DELETE" })
    if (!res.ok) setMethods(prev)
    else router.refresh()
  }

  const stats = [
    { label: "Paid so far", value: money(total("paid")), bg: "bg-mint" },
    { label: "Pending", value: money(total("pending")), bg: "bg-sun" },
    { label: "Refunded", value: money(total("refunded")), bg: "bg-white" },
  ]

  return (
    <>
      {celebrate && banner && <SuccessOverlay reference={banner.reference} onDone={dismiss} />}
      <header className="pop-in">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">Payments</h1>
        <p className="mt-2 max-w-xl text-lg text-plum/75">Deposits, invoices and refunds across every event, plus the ways you pay.</p>
      </header>

      {banner && (
        <p role="status" className={`toon-card mt-6 p-4 font-semibold ${banner.status === "paid" ? "bg-mint" : banner.status === "pending" ? "bg-sun" : "bg-coral"}`}>
          {banner.status === "paid" ? `Payment received. Reference ${banner.reference}.` : banner.status === "pending" ? `Payment ${banner.reference} is still processing.` : `Payment ${banner.reference} did not go through. You have not been charged.`}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map((s, i) => (
          <div key={s.label} className={`toon-card pop-in ${s.bg} p-5`} style={{ ["--d" as string]: `${60 + i * 50}ms` }}>
            <p className="text-sm font-semibold text-plum/70">{s.label}</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="tx-h" className="pop-in mt-10" style={{ ["--d" as string]: "220ms" }}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="tx-h" className="font-display text-2xl font-bold">Transaction history</h2>
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-full border-2 border-plum px-3.5 py-1.5 text-sm font-semibold capitalize transition-[transform,background-color,color] duration-150 ${EASE} active:scale-[0.97] ${filter === f ? "bg-plum text-cream" : "bg-white"}`}>
                {f} <span className="tabular-nums opacity-70">{count(f)}</span>
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="toon-card mt-4 bg-white p-8 text-center font-medium text-plum/70">No {filter} transactions yet.</p>
        ) : (
          <ul className="toon-card mt-4 divide-y-2 divide-plum/12 overflow-hidden bg-white p-0">
            {shown.map((t) => {
              const st = STATUS[t.status]
              return (
                <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-5">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="truncate font-bold">{t.vendor}</p>
                    <p className="truncate text-sm font-medium text-plum/65">{t.event} · {t.description}</p>
                    <p className="text-xs font-medium text-plum/50">{dateLabel(t.date)} · {t.method} · <span className="font-mono">{t.reference}</span></p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full border-2 border-plum px-2.5 py-1 text-xs font-bold ${st.cls}`}><st.Icon className="size-3.5" aria-hidden />{st.label}</span>
                  <p className={`w-24 text-right font-display text-xl font-bold tabular-nums ${t.status === "refunded" ? "text-plum/50 line-through decoration-2" : ""}`}>{money(t.amount)}</p>
                  {t.status === "pending" ? (
                    <span className="w-[8.5rem] text-right text-xs font-medium text-plum/55">Receipt after payment clears</span>
                  ) : (
                    <button type="button" onClick={() => { downloadReceipt(t); setDownloaded(t.id); setTimeout(() => setDownloaded((d) => (d === t.id ? null : d)), 1600) }} className={`flex w-[8.5rem] items-center justify-center gap-1.5 rounded-xl border-2 border-plum bg-cream px-3 py-2 text-sm font-bold transition-transform duration-150 ${EASE} active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sun`} aria-label={`Download receipt for ${t.vendor}, ${t.reference}`}>
                      {downloaded === t.id ? <><CheckCircle2 className="size-4" aria-hidden />Saved</> : <><Download className="size-4" aria-hidden />Receipt</>}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="pm-h" className="pop-in mt-12" style={{ ["--d" as string]: "280ms" }}>
        <div className="flex items-end justify-between gap-3">
          <h2 id="pm-h" className="font-display text-2xl font-bold">Payment methods</h2>
          <Link href="/my-events" className="toon-btn flex items-center gap-1.5 bg-coral !px-4 !py-2 text-sm"><Plus className="size-4" aria-hidden />Pay for an event</Link>
        </div>

        {methods.length === 0 ? (
          <p className="toon-card mt-4 bg-white p-8 text-center font-medium text-plum/70">No saved methods yet. Cards and mobile money you pay with through Paystack are saved here for next time.</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {methods.map((m) => {
              const momo = m.kind === "momo"
              const net = momo ? NETWORKS[m.network] : null
              const asking = confirmId === m.id
              return (
                <li key={m.id} className="toon-card flex flex-col gap-4 bg-white p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl border-[2.5px] border-plum" style={{ background: net?.color ?? "#7B61FF" }}>
                      {momo ? <Smartphone className="size-6 text-plum" aria-hidden /> : <CreditCard className="size-6 text-white" aria-hidden />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{momo ? net!.label : `${m.brand} ending ${m.last4}`}</p>
                      <p className="truncate text-sm font-medium text-plum/65">{momo ? m.number : `Expires ${m.expiry}`} · {m.holder}</p>
                    </div>
                    {m.isDefault && <span className="rounded-full border-2 border-plum bg-sun px-2.5 py-0.5 text-xs font-bold">Default</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {!m.isDefault && (
                      <button type="button" onClick={() => setDefault(m.id)} className={`flex items-center gap-1.5 rounded-xl border-2 border-plum px-3 py-1.5 text-sm font-semibold transition-transform duration-150 ${EASE} active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sun`}><Star className="size-4" aria-hidden />Make default</button>
                    )}
                    <span className="flex-1" />
                    {asking ? (
                      <>
                        <button type="button" onClick={() => setConfirmId(null)} className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition-transform duration-150 ${EASE} active:scale-[0.97]`}>Keep</button>
                        <button type="button" onClick={() => remove(m.id)} className={`rounded-xl border-2 border-plum bg-coral px-3 py-1.5 text-sm font-bold transition-transform duration-150 ${EASE} active:scale-[0.97]`}>Remove</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setConfirmId(m.id)} aria-label={`Remove ${momo ? net!.label : m.brand}`} className={`grid size-9 place-items-center rounded-xl transition-transform duration-150 ${EASE} active:scale-90 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-plum/10`}><Trash2 className="size-4.5" aria-hidden /></button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

    </>
  )
}
