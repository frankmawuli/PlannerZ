import type { Metadata } from "next"
import Link from "next/link"

import { AuthShell } from "@/components/auth/auth-shell"
import { LoginForm } from "@/components/auth/login-form"

export const metadata: Metadata = { title: "Log in · PartyPlanner" }

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "That email is already registered with a password. Log in with it instead.",
  CredentialsSignin: "That email and password don't match. Try again?",
  AccessDenied: "Access denied. Please try another account.",
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; verified?: string }> }) {
  const { error, verified } = await searchParams
  const initialError = error ? (ERRORS[error] ?? "Something went wrong signing you in. Please try again.") : undefined

  return (
    <AuthShell
      title="Welcome back!"
      subtitle="Log in to pick up your party plans right where you left off."
      footer={
        <>
          New here?{" "}
          <Link href="/signup" className="rounded-md font-bold text-coral underline decoration-2 underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      {verified && <p role="status" className="toon-card mb-4 bg-mint p-3 text-sm font-semibold">Email verified! Log in to get started.</p>}
      <LoginForm initialError={initialError} />
    </AuthShell>
  )
}
