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

export default async function AnimalsPage() {
  const [animalsResult, lotsResult, breedsResult, farmsResult] =
    await Promise.all([
      getAnimals(),
      getAnimalLots(),
      getAnimalBreeds(),
      getFarms(),
    ])
  const errors = [
    animalsResult.error,
    lotsResult.error,
    breedsResult.error,
    farmsResult.error,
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
        farms={farmsResult.data}
        initialAnimals={animalsResult.data}
        initialLots={lotsResult.data}
      />
    </div>
  )
}
