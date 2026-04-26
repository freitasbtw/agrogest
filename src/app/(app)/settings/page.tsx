import { BreedsManager } from "@/components/settings/breeds-manager"
import { SetupNotice } from "@/components/setup-notice"
import { getAnimalBreeds } from "@/lib/data/agro"

export default async function SettingsPage() {
  const breedsResult = await getAnimalBreeds()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-normal">
          Parametros
        </h1>
        <p className="text-sm text-muted-foreground">
          Cadastre racas para padronizar os menus de animais e lotes.
        </p>
      </div>
      {breedsResult.error && <SetupNotice message={breedsResult.error} />}
      <BreedsManager initialBreeds={breedsResult.data} />
    </div>
  )
}
