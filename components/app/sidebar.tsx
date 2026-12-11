"use client"

import { LogOut, Menu, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import * as React from "react"

import { Logo } from "@/components/landing/art"
import { MAIN_NAV, PREFERENCES_NAV, type NavItem } from "./nav"

function NavLink({ item, active, onNavigate, delay }: { item: NavItem; active: boolean; onNavigate: () => void; delay: number }) {
  const Icon = item.icon
  return (
    <li className="pop-in" style={{ ["--d" as string]: `${delay}ms` }}>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`nav-link group flex min-h-12 items-center gap-3 rounded-2xl border-[2.5px] px-3.5 font-display text-[17px] font-semibold ${
          active
            ? "border-plum bg-sun shadow-[0_3px_0_#29243B]"
            : "border-transparent hover:bg-plum/[0.06]"
        }`}
      >
        <span
          className={`grid size-8 place-items-center rounded-xl border-2 transition-colors duration-150 ${
            active ? "border-plum bg-white" : "border-transparent"
          }`}
        >
          <Icon className="size-[19px]" strokeWidth={2.4} aria-hidden />
        </span>
        {item.label}
      </Link>
    </li>
  )
}

export function Sidebar({
  user,
  signOutAction,
}: {
  user: { name: string; email: string }
  signOutAction: () => Promise<void>
}) {
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  const close = () => setOpen(false)
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("")

  return (
    <>
      {/* mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b-[2.5px] border-plum bg-cream px-4 py-3 lg:hidden">
        <Link href="/dashboard" aria-label="PartyPlanner dashboard" className="rounded-md">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          className="toon-btn !size-12 !rounded-2xl !p-0 bg-white !shadow-[0_3px_0_#29243B]"
        >
          <Menu className="size-6" strokeWidth={2.4} aria-hidden />
        </button>
      </header>

      {/* backdrop */}
      <div
        onClick={close}
        aria-hidden
        className={`fixed inset-0 z-40 bg-plum/40 transition-opacity duration-200 ease-out lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        data-open={open}
        aria-label="Sidebar"
        className="sidebar fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r-[2.5px] border-plum bg-cream p-4 lg:sticky lg:top-0 lg:z-auto lg:h-svh lg:translate-x-0"
      >
        <div className="flex items-center justify-between px-1 pt-1 pb-5">
          <Link href="/dashboard" onClick={close} aria-label="PartyPlanner dashboard" className="rounded-md">
            <Logo />
          </Link>
          <button
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="grid size-10 place-items-center rounded-xl transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90 lg:hidden"
          >
            <X className="size-6" aria-hidden />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto">
          <ul className="flex flex-col gap-1.5">
            {MAIN_NAV.map((item, i) => (
              <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={close} delay={i * 35} />
            ))}
          </ul>

          <p className="mt-7 mb-2 px-3.5 text-xs font-semibold tracking-[0.16em] text-plum/60">PREFERENCES</p>
          <ul className="flex flex-col gap-1.5">
            {PREFERENCES_NAV.map((item, i) => (
              <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={close} delay={(MAIN_NAV.length + i) * 35} />
            ))}
          </ul>
        </nav>

        <div className="toon-card mt-4 flex items-center gap-3 !rounded-3xl bg-white p-3 !shadow-[4px_4px_0_#29243B]">
          <div className="grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-plum bg-mint font-display text-lg font-bold">
            {initials || "P"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-plum/65">{user.email}</p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              aria-label="Log out"
              className="grid size-10 place-items-center rounded-xl transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-coral/20 active:scale-90"
            >
              <LogOut className="size-5" strokeWidth={2.4} aria-hidden />
            </button>
          </form>
        </div>
      </aside>
    </>
  )
}
