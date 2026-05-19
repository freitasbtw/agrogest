import { redirect } from "next/navigation"

import { BrandMark } from "@/components/brand-mark"
import { InvitationAcceptCard } from "@/components/invitations/invitation-accept-card"
import { SetupNotice } from "@/components/setup-notice"
import { createSupabaseServerClient } from "@/lib/supabase/server"

type InvitationPageProps = {
  params: Promise<{ token: string }>
}

export default async function InvitationPage({ params }: InvitationPageProps) {
  const { token } = await params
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
    redirect(`/login?next=/convites/${encodeURIComponent(token)}`)
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background px-4 py-10">
      <BrandMark className="h-12 w-auto" />
      <InvitationAcceptCard
        token={token}
        userEmail={data.claims.email ?? "Conta AgroGest"}
      />
    </main>
  )
}
