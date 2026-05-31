import { UserIcon } from "lucide-react"

import { AccountManager } from "@/components/settings/account-manager"
import { PageHeader } from "@/components/page-header"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export default async function AccountPage() {
  const supabase = await createSupabaseServerClient()
  const userEmail =
    supabase !== null
      ? ((await supabase.auth.getClaims()).data?.claims?.email ?? "")
      : ""

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Gerencie seu perfil, senha e dados da conta."
        icon={UserIcon}
        title="Configurações"
      />
      <AccountManager userEmail={userEmail} />
    </div>
  )
}
