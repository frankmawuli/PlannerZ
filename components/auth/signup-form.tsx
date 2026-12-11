"use client"

import * as React from "react"

import { googleAction, signupAction } from "@/app/(auth)/actions"
import type { AuthFormState } from "@/lib/auth-schemas"
import { Divider, Field, FormError, GoogleButton, PasswordInput, SubmitButton, TextInput } from "./fields"

function strength(pw: string) {
  let s = 0
  if (pw.length >= 8) s++
  if (pw.length >= 12) s++
  if (/[a-zA-Z]/.test(pw) && /[0-9]/.test(pw)) s++
  if (/[^a-zA-Z0-9]/.test(pw) && pw.length >= 8) s++
  return s
}

const LABELS = ["", "Needs work", "Getting there", "Good", "Party-proof!"]
const COLORS = ["bg-plum/15", "bg-coral", "bg-sun", "bg-mint", "bg-mint"]

export function SignupForm() {
  const [state, action] = React.useActionState<AuthFormState, FormData>(signupAction, {})
  const [pw, setPw] = React.useState("")
  const fe = state.fieldErrors ?? {}
  const v = state.values ?? {}
  const score = pw ? Math.max(1, strength(pw)) : 0
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="flex flex-col gap-4">
      <GoogleButton action={googleAction} label="Sign up with Google" delay={90} />
      <Divider />
      <form action={action} noValidate className="flex flex-col gap-4">
        <FormError message={state.error} />
        <Field label="Full name" name="fullName" error={fe.fullName} delay={250}>
          <TextInput name="fullName" autoComplete="name" placeholder="Petter Parker" defaultValue={v.fullName} error={fe.fullName} />
        </Field>
        <Field label="Email" name="email" error={fe.email} delay={285}>
          <TextInput name="email" type="email" autoComplete="email" inputMode="email" placeholder="you@party.com" defaultValue={v.email} error={fe.email} />
        </Field>
        <Field label="Date of birth" name="dateOfBirth" error={fe.dateOfBirth} delay={320}>
          <TextInput name="dateOfBirth" type="date" autoComplete="bday" max={today} min="1900-01-01" defaultValue={v.dateOfBirth} error={fe.dateOfBirth} />
        </Field>
        <Field label="Password" name="password" error={fe.password} delay={350}>
          <PasswordInput name="password" autoComplete="new-password" placeholder="8+ characters, letters & numbers" error={fe.password} onValue={setPw} />
          <div className="mt-2 flex items-center gap-2" aria-live="polite">
            <div className="flex flex-1 gap-1.5" aria-hidden>
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`h-2 flex-1 rounded-full border-2 border-plum transition-colors duration-200 ${i <= score ? COLORS[score] : "bg-white"}`}
                />
              ))}
            </div>
            <span className="w-24 text-right text-xs font-semibold text-plum/70">{LABELS[score]}</span>
          </div>
        </Field>
        <Field label="Confirm password" name="confirmPassword" error={fe.confirmPassword} delay={380}>
          <PasswordInput name="confirmPassword" autoComplete="new-password" placeholder="Type it once more" error={fe.confirmPassword} />
        </Field>
        <SubmitButton delay={410}>Create my account</SubmitButton>
      </form>
    </div>
  )
}
