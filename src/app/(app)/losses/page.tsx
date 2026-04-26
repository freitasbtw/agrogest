import { LossesManager } from "@/components/losses/losses-manager"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAnimalLots,
  getAnimals,
  getLossesData,
} from "@/lib/data/agro"

export default async function LossesPage() {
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
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-normal">
          Baixas e Mortalidade
        </h1>
        <p className="text-sm text-muted-foreground">
          Registre perdas ou mortes por animal individual ou por lote.
        </p>
      </div>
      {error && <SetupNotice message={error} />}
      <LossesManager
        initialAnimalLosses={lossesResult.data.animalLosses}
        initialAnimals={animalsResult.data}
        initialLotLosses={lossesResult.data.lotLosses}
        initialLots={lotsResult.data}
      />
    </div>
  )
}
