// import { redirect } from "next/navigation"

import { Sidebar } from "@/components/app/sidebar"
import { auth, signOut } from "@/lib/auth"

async function signOutAction() {
  "use server"
  await signOut({ redirectTo: "/" })
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  // TODO: re-enable the auth guard when done previewing
  // if (!session?.user?.id) redirect("/login")

  const email = session?.user?.email ?? ""
  const name = session?.user?.name ?? (email.split("@")[0] || "Guest")

  return (
    <div className="landing min-h-svh lg:flex">
      <Sidebar user={{ name, email }} signOutAction={signOutAction} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
