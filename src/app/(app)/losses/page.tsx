import { SkullIcon } from "lucide-react"

import { LossesManager } from "@/components/losses/losses-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAnimalLots,
  getAnimals,
  getFarms,
  getLossesData,
} from "@/lib/data/agro"
import {
  filterAnimalsByFarm,
  filterLossesDataByFarm,
  filterLotsByFarm,
  resolveFarmViewId,
  type SearchParamsRecord,
} from "@/lib/data/farm-view"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

type LossesPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function LossesPage({ searchParams }: LossesPageProps) {
  const accessProfile = await requireFarmPageAccess("losses")
  const params = await searchParams
  const [animalsResult, lotsResult, lossesResult, farmsResult] = await Promise.all([
    getAnimals(),
    getAnimalLots(),
    getLossesData(),
    getFarms(),
  ])
  const errors = [
    animalsResult.error,
    lotsResult.error,
    lossesResult.error,
    farmsResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null
  const selectedFarmId = resolveFarmViewId(params, farmsResult.data)
  const lots = filterLotsByFarm(lotsResult.data, selectedFarmId)
  const animals = filterAnimalsByFarm(
    animalsResult.data,
    lotsResult.data,
    selectedFarmId
  )
  const lossesData = filterLossesDataByFarm(
    lossesResult.data,
    lotsResult.data,
    animalsResult.data,
    selectedFarmId
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Registre perdas ou mortes por animal individual ou por lote."
        icon={SkullIcon}
        stats={[
          {
            value: lossesData.animalLosses.length + lossesData.lotLosses.length,
            label: "baixas registradas",
          },
        ]}
        title="Baixas e Mortalidade"
      />
      {error && <SetupNotice message={error} />}
      <LossesManager
        canWrite={accessProfile.canWrite("losses")}
        initialAnimalLosses={lossesData.animalLosses}
        initialAnimals={animals}
        initialLotLosses={lossesData.lotLosses}
        initialLots={lots}
        key={selectedFarmId ?? "all"}
      />
    </div>
  )
}
