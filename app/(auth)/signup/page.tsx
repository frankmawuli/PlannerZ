import type { Metadata } from "next"
import Link from "next/link"

import { AuthShell } from "@/components/auth/auth-shell"
import { SignupForm } from "@/components/auth/signup-form"

export const metadata: Metadata = { title: "Sign up · PartyPlanner" }

export default function SignupPage() {
  return (
    <AuthShell
      title="Let's get this party started"
      subtitle="Create your free account. It takes less than a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="rounded-md font-bold text-coral underline decoration-2 underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  )
}
