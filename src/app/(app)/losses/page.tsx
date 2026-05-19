import { SkullIcon } from "lucide-react"

import { LossesManager } from "@/components/losses/losses-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAnimalLots,
  getAnimals,
  getLossesData,
} from "@/lib/data/agro"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

export default async function LossesPage() {
  const accessProfile = await requireFarmPageAccess("losses")
  const [animalsResult, lotsResult, lossesResult] = await Promise.all([
    getAnimals(),
    getAnimalLots(),
    getLossesData(),
  ])
  const errors = [
    animalsResult.error,
    lotsResult.error,
    lossesResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Registre perdas ou mortes por animal individual ou por lote."
        icon={SkullIcon}
        stats={[
          {
            value: lossesResult.data.animalLosses.length + lossesResult.data.lotLosses.length,
            label: "baixas registradas",
          },
        ]}
        title="Baixas e Mortalidade"
      />
      {error && <SetupNotice message={error} />}
      <LossesManager
        canWrite={accessProfile.canWrite("losses")}
        initialAnimalLosses={lossesResult.data.animalLosses}
        initialAnimals={animalsResult.data}
        initialLotLosses={lossesResult.data.lotLosses}
        initialLots={lotsResult.data}
      />
    </div>
  )
}
