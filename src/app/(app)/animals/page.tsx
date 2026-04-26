import { AnimalsManager } from "@/components/animals/animals-manager"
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
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-normal">
          Modulo de Animais
        </h1>
        <p className="text-sm text-muted-foreground">
          Controle de animais individuais e lotes por entrada, raca, sexo e idade.
        </p>
      </div>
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
