import { redirect } from "next/navigation"

import { AppShell } from "@/components/app-shell"
import { SetupNotice } from "@/components/setup-notice"
import { getFarms } from "@/lib/data/agro"
import { getFarmAccessProfile } from "@/lib/data/farm-access"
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

  const { data, error } = await supabase.auth.getClaims()

  if (error || data?.claims === undefined) {
    redirect("/entrar")
  }

  const [accessProfile, farmsResult] = await Promise.all([
    getFarmAccessProfile(),
    getFarms(),
  ])

  return (
    <AppShell
      accessProfile={{ readableScopes: accessProfile.readableScopes }}
      farms={farmsResult.data.map((farm) => ({ id: farm.id, name: farm.name }))}
      userEmail={data.claims.email ?? "Conta AgroGest"}
    >
      {children}
    </AppShell>
  )
}
