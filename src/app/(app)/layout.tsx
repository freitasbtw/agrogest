import { redirect } from "next/navigation"

import { AppShell } from "@/components/app-shell"
import { SetupNotice } from "@/components/setup-notice"
import { createSupabaseServerClient } from "@/lib/supabase/server"

type ProtectedLayoutProps = {
  children: React.ReactNode
}

export default async function ProtectedLayout({ children }: ProtectedLayoutProps) {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4">
        <SetupNotice />
      </div>
    )
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user === null) {
    redirect("/login")
  }

  return <AppShell userEmail={user.email ?? "Conta AgroGest"}>{children}</AppShell>
}

