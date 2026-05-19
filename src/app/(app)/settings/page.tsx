import { SlidersHorizontalIcon } from "lucide-react"

import { BreedsManager } from "@/components/settings/breeds-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import { getAnimalBreeds } from "@/lib/data/agro"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

export default async function SettingsPage() {
  const accessProfile = await requireFarmPageAccess("settings")
  const breedsResult = await getAnimalBreeds()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Raças padrão e personalizadas para cadastros de animais e lotes."
        icon={SlidersHorizontalIcon}
        stats={[{ value: breedsResult.data.length, label: "raças cadastradas" }]}
        title="Parâmetros"
      />
      {breedsResult.error && <SetupNotice message={breedsResult.error} />}
      <BreedsManager
        canWrite={accessProfile.canWrite("settings")}
        initialBreeds={breedsResult.data}
      />
    </div>
  )
}
