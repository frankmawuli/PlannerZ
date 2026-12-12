import type { Metadata } from "next"
import Link from "next/link"

import { AuthShell } from "@/components/auth/auth-shell"
import { ResendForm } from "@/components/auth/resend-form"

export const metadata: Metadata = { title: "Verify your email · PartyPlanner" }

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string; invalid?: string; needed?: string }> }) {
  const { email = "", invalid, needed } = await searchParams
  const intro = invalid
    ? "That verification link is invalid or has expired. Request a new one below."
    : needed
      ? "Please verify your email before logging in. Request a fresh link below if you can't find ours."
      : email
        ? `We sent a verification link to ${email}. Click it to activate your account.`
        : "Enter your email and we'll send you a verification link."

  return (
    <AuthShell
      title="Check your inbox"
      subtitle={intro}
      footer={
        <Link href="/login" className="rounded-md font-bold text-coral underline decoration-2 underline-offset-4">
          Back to log in
        </Link>
      }
    >
      <ResendForm email={email} />
    </AuthShell>
  )
}
