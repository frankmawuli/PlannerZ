"use client"

import * as React from "react"
import { useFormStatus } from "react-dom"

export function Field({
  label,
  name,
  error,
  delay = 0,
  children,
}: {
  label: string
  name: string
  error?: string
  delay?: number
  children: React.ReactNode
}) {
  return (
    <div className="pop-in" style={{ ["--d" as string]: `${delay}ms` }}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <div className="field-error" id={`${name}-error`} role="alert">
          <p className="pt-1.5 text-sm font-semibold text-coral">{error}</p>
        </div>
      )}
    </div>
  )
}

export function TextInput({
  name,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { name: string; error?: string }) {
  return (
    <input
      id={name}
      name={name}
      aria-invalid={!!error}
      aria-describedby={error ? `${name}-error` : undefined}
      className="toon-input"
      {...props}
    />
  )
}

export function PasswordInput({
  name,
  error,
  onValue,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
  name: string
  error?: string
  onValue?: (v: string) => void
}) {
  const [show, setShow] = React.useState(false)
  return (
    <div className="relative">
      <input
        id={name}
        name={name}
        type={show ? "text" : "password"}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        className="toon-input !pr-14"
        onChange={(e) => onValue?.(e.target.value)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-plum/70 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90"
      >
        <span className="relative size-6">
          <Eye visible={!show} />
          <EyeOff visible={show} />
        </span>
      </button>
    </div>
  )
}

const swap = (visible: boolean): React.CSSProperties => ({
  position: "absolute",
  inset: 0,
  opacity: visible ? 1 : 0,
  transform: visible ? "scale(1)" : "scale(0.7)",
  filter: visible ? "blur(0)" : "blur(2px)",
  transition: "opacity 160ms ease, transform 160ms cubic-bezier(0.23,1,0.32,1), filter 160ms ease",
})

function Eye({ visible }: { visible: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={swap(visible)} aria-hidden>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeOff({ visible }: { visible: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={swap(visible)} aria-hidden>
      <path d="M2 12s3.6-7 10-7c2 0 3.7.7 5.2 1.6M22 12s-3.6 7-10 7c-2 0-3.7-.7-5.2-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </svg>
  )
}

export function SubmitButton({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      aria-disabled={pending}
      onClick={(e) => pending && e.preventDefault()}
      className="toon-btn pop-in w-full bg-coral text-white"
      style={{ ["--d" as string]: `${delay}ms` }}
    >
      <span className="relative grid place-items-center">
        <span
          style={{
            opacity: pending ? 0 : 1,
            filter: pending ? "blur(2px)" : "none",
            transition: "opacity 160ms ease, filter 160ms ease",
          }}
        >
          {children}
        </span>
        <span
          className="absolute"
          style={{ opacity: pending ? 1 : 0, transition: "opacity 160ms ease" }}
          aria-hidden={!pending}
        >
          <span className="spinner block !border-white/40 !border-t-white" />
        </span>
      </span>
    </button>
  )
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <div className="field-error" role="alert">
      <p className="rounded-2xl border-2 border-plum bg-sun px-4 py-3 text-sm font-semibold">{message}</p>
    </div>
  )
}

export function Divider() {
  return (
    <div className="pop-in my-1 flex items-center gap-4 text-sm font-semibold text-plum/50" style={{ ["--d" as string]: "210ms" }}>
      <span className="h-0.5 flex-1 rounded bg-plum/15" />
      or
      <span className="h-0.5 flex-1 rounded bg-plum/15" />
    </div>
  )
}

export function GoogleButton({ action, label, delay = 0 }: { action: () => Promise<void>; label: string; delay?: number }) {
  return (
    <form action={action} className="pop-in" style={{ ["--d" as string]: `${delay}ms` }}>
      <GoogleInner label={label} />
    </form>
  )
}

function GoogleInner({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" aria-disabled={pending} className="toon-btn w-full bg-white" onClick={(e) => pending && e.preventDefault()}>
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
        <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.4Z" />
        <path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5Z" />
        <path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4l3.8-3Z" />
        <path fill="#EA4335" d="M12 5.4c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.4 9 5.4 12 5.4Z" />
      </svg>
      {pending ? "Opening Google…" : label}
    </button>
  )
}
