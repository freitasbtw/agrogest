import { MapPinnedIcon } from "lucide-react"

import { FarmsManager } from "@/components/farms/farms-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import { requireFarmPageAccess } from "@/lib/data/farm-access"
import { getFarms } from "@/lib/data/agro"

export default async function FarmsPage() {
  const accessProfile = await requireFarmPageAccess("farms")
  const result = await getFarms()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Cadastre e gerencie propriedades com localização, área e tipo de cultura."
        icon={MapPinnedIcon}
        stats={[{ value: result.data.length, label: result.data.length === 1 ? "fazenda" : "fazendas" }]}
        title="Fazendas"
      />
      {result.error && <SetupNotice message={result.error} />}
      <FarmsManager
        canCreateFarms={!accessProfile.isRestricted}
        canManageFarms={accessProfile.canWrite("farms")}
        currentUserId={accessProfile.userId}
        initialFarms={result.data}
      />
    </div>
  )
}
