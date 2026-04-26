import { FarmsManager } from "@/components/farms/farms-manager"
import { SetupNotice } from "@/components/setup-notice"
import { getFarms } from "@/lib/data/agro"

export default async function FarmsPage() {
  const result = await getFarms()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-normal">
          Modulo de Fazendas
        </h1>
        <p className="text-sm text-muted-foreground">
          CRUD de propriedades com localizacao, area e cultura.
        </p>
      </div>
      {result.error && <SetupNotice message={result.error} />}
      <FarmsManager initialFarms={result.data} />
    </div>
  )
}

