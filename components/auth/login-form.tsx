"use client"

import * as React from "react"

import { googleAction, loginAction } from "@/app/(auth)/actions"
import type { AuthFormState } from "@/lib/auth-schemas"
import { Divider, Field, FormError, GoogleButton, PasswordInput, SubmitButton, TextInput } from "./fields"

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action] = React.useActionState<AuthFormState, FormData>(loginAction, {})
  const fe = state.fieldErrors ?? {}

  return (
    <div className="flex flex-col gap-4">
      <GoogleButton action={googleAction} label="Continue with Google" delay={90} />
      <Divider />
      <form action={action} noValidate className="flex flex-col gap-4">
        <FormError message={state.error ?? initialError} />
        <Field label="Email" name="email" error={fe.email} delay={250}>
          <TextInput name="email" type="email" autoComplete="email" inputMode="email" placeholder="you@party.com" defaultValue={state.values?.email} error={fe.email} />
        </Field>
        <Field label="Password" name="password" error={fe.password} delay={290}>
          <PasswordInput name="password" autoComplete="current-password" placeholder="Your password" error={fe.password} />
        </Field>
        <SubmitButton delay={330}>Log in</SubmitButton>
      </form>
    </div>
  )
}
