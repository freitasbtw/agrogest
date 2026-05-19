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
import { requireFarmPageAccess } from "@/lib/data/farm-access"
import { getOnboardingState } from "@/lib/data/onboarding"

export default async function AnimalsPage() {
  const accessProfile = await requireFarmPageAccess("animals")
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Gerencie animais individuais e lotes por entrada, raça, sexo e faixa etária."
        icon={BeefIcon}
        stats={[{ value: animalsResult.data.length, label: "cabecas no rebanho" }]}
        title="Animais"
      />
      {error && <SetupNotice message={error} />}
      <AnimalsManager
        breeds={breedsResult.data}
        canWrite={accessProfile.canWrite("animals")}
        farms={farmsResult.data}
        initialAnimals={animalsResult.data}
        initialLots={lotsResult.data}
        onboardingState={onboardingResult.data}
      />
    </div>
  )
}
