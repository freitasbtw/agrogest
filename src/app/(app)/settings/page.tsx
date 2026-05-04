import { SlidersHorizontalIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { SettingsManager } from "@/components/settings/settings-manager"
import { SetupNotice } from "@/components/setup-notice"
import { getActivityLogs, getAnimalBreeds } from "@/lib/data/agro"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export default async function SettingsPage() {
  const supabase = await createSupabaseServerClient()
  const userEmail =
    supabase !== null
      ? ((await supabase.auth.getClaims()).data?.claims?.email ?? "")
      : ""

  const [breedsResult, logsResult] = await Promise.all([
    getAnimalBreeds(),
    getActivityLogs(),
  ])

  const error = breedsResult.error ?? logsResult.error ?? null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Racas, auditoria, perfil e gestao de dados."
        icon={SlidersHorizontalIcon}
        stats={[{ value: breedsResult.data.length, label: "racas cadastradas" }]}
        title="Parametros"
      />
      {error && <SetupNotice message={error} />}
      <SettingsManager
        initialBreeds={breedsResult.data}
        initialLogs={logsResult.data}
        userEmail={userEmail}
      />
    </div>
  )
}
