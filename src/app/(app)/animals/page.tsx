import { BeefIcon } from "lucide-react"

import { AnimalsManager } from "@/components/animals/animals-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAnimalBreeds,
  getAnimalLots,
  getAnimals,
  getFarms,
} from "@/lib/data/agro"
import {
  filterAnimalsByFarm,
  filterFarmsByView,
  filterLotsByFarm,
  resolveFarmViewId,
  type SearchParamsRecord,
} from "@/lib/data/farm-view"
import { requireFarmPageAccess } from "@/lib/data/farm-access"
import { getOnboardingState } from "@/lib/data/onboarding"

type AnimalsPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function AnimalsPage({ searchParams }: AnimalsPageProps) {
  const accessProfile = await requireFarmPageAccess("animals")
  const params = await searchParams
  const [animalsResult, lotsResult, breedsResult, farmsResult, onboardingResult] =
    await Promise.all([
      getAnimals(),
      getAnimalLots(),
      getAnimalBreeds(),
      getFarms(),
      getOnboardingState(),
    ])
  const errors = [
    animalsResult.error,
    lotsResult.error,
    breedsResult.error,
    farmsResult.error,
    onboardingResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null
  const selectedFarmId = resolveFarmViewId(params, farmsResult.data)
  const farms = filterFarmsByView(farmsResult.data, selectedFarmId)
  const lots = filterLotsByFarm(lotsResult.data, selectedFarmId)
  const animals = filterAnimalsByFarm(
    animalsResult.data,
    lotsResult.data,
    selectedFarmId
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Gerencie animais individuais e lotes por entrada, raça, sexo e faixa etária."
        icon={BeefIcon}
        stats={[{ value: animals.length, label: "cabecas no rebanho" }]}
        title="Animais"
      />
      {error && <SetupNotice message={error} />}
      <AnimalsManager
        breeds={breedsResult.data}
        canWrite={accessProfile.canWrite("animals")}
        farms={farms}
        initialAnimals={animals}
        initialLots={lots}
        key={selectedFarmId ?? "all"}
        onboardingState={onboardingResult.data}
        selectedFarmId={selectedFarmId}
      />
    </div>
  )
}
