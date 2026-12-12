"use client"

import * as React from "react"

import { resendVerificationAction } from "@/app/(auth)/actions"
import type { AuthFormState } from "@/lib/auth-schemas"
import { Field, FormError, SubmitButton, TextInput } from "./fields"

export function ResendForm({ email }: { email: string }) {
  const [state, action] = React.useActionState<AuthFormState, FormData>(resendVerificationAction, {})
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormError message={state.error} />
      {state.values?.sent && (
        <p role="status" className="toon-card bg-mint p-3 text-sm font-semibold">If that account needs verifying, a new link is on its way. Check your spam folder too.</p>
      )}
      <Field label="Email" name="email" delay={100}>
        <TextInput name="email" type="email" autoComplete="email" inputMode="email" defaultValue={email} placeholder="you@party.com" />
      </Field>
      <SubmitButton delay={140}>Resend verification email</SubmitButton>
    </form>
  )
}
