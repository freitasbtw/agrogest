import type { FormEvent } from "react"
import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import type { SelectFieldOption as SelectItemOption } from "@/components/shared/select-field"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  animalBreedResponseSchema,
  animalLotCreateResponseSchema,
  animalLotResponseSchema,
  animalResponseSchema,
  animalSpecies,
  animalSpeciesLabels,
  farmResponseSchema,
} from "@/lib/schemas/agro"
import type { OnboardingState } from "@/lib/data/onboarding"
import type {
  Animal,
  AnimalBreed,
  AnimalLot,
  AnimalSpecies,
  Farm,
} from "@/lib/supabase/database.types"

import {
  createBreedValue,
  createFarmValue,
  emptyAnimalDraft,
  emptyBreedDraft,
  emptyFarmDraft,
  emptyLotDraft,
  noBreedValue,
  noFarmValue,
} from "./constants"
import {
  animalDraftForFarm,
  animalPayloadFromDraft,
  animalToDraft,
  getPageCount,
  lotDraftForFarm,
  lotPayloadFromDraft,
  lotToDraft,
  pagedItems,
  positiveProduct,
} from "./helpers"
import type {
  AnimalDraft,
  AnimalLotDraft,
  BreedDraft,
  EntryMode,
  FarmDraft,
  FormTarget,
} from "./types"

export type AnimalsManagerProps = {
  breeds: AnimalBreed[]
  canWrite?: boolean
  farms: Farm[]
  initialAnimals: Animal[]
  initialLots: AnimalLot[]
  onboardingState: OnboardingState
  selectedFarmId?: string | null
}

export function useAnimalsManager({
  breeds,
  canWrite = true,
  farms,
  initialAnimals,
  initialLots,
  onboardingState,
  selectedFarmId,
}: AnimalsManagerProps) {
  const router = useRouter()
  const [mode, setMode] = useState<EntryMode>("single")
  const [farmOptions, setFarmOptions] = useState(farms)
  const [breedOptions, setBreedOptions] = useState(breeds)
  const [animals, setAnimals] = useState(initialAnimals)
  const [lots, setLots] = useState(initialLots)
  const [animalDraft, setAnimalDraft] = useState<AnimalDraft>(() =>
    animalDraftForFarm(selectedFarmId)
  )
  const [lotDraft, setLotDraft] = useState<AnimalLotDraft>(() =>
    lotDraftForFarm(selectedFarmId)
  )
  const [farmDraft, setFarmDraft] = useState<FarmDraft>(emptyFarmDraft)
  const [breedDraft, setBreedDraft] = useState<BreedDraft>(emptyBreedDraft)
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null)
  const [editingLot, setEditingLot] = useState<AnimalLot | null>(null)
  const [editAnimalDraft, setEditAnimalDraft] = useState<AnimalDraft>(emptyAnimalDraft)
  const [editLotDraft, setEditLotDraft] = useState<AnimalLotDraft>(emptyLotDraft)
  const [error, setError] = useState<string | null>(null)
  const [farmError, setFarmError] = useState<string | null>(null)
  const [breedError, setBreedError] = useState<string | null>(null)
  const [isFarmDialogOpen, setIsFarmDialogOpen] = useState(false)
  const [isBreedDialogOpen, setIsBreedDialogOpen] = useState(false)
  const [quickFarmTarget, setQuickFarmTarget] = useState<FormTarget | null>(null)
  const [quickBreedTarget, setQuickBreedTarget] = useState<FormTarget | null>(null)
  const [animalPage, setAnimalPage] = useState(1)
  const [lotPage, setLotPage] = useState(1)
  const [animalSearch, setAnimalSearch] = useState("")
  const [lotSearch, setLotSearch] = useState("")
  const [isAnimalPending, setIsAnimalPending] = useState(false)
  const [isLotPending, setIsLotPending] = useState(false)
  const [isFarmPending, setIsFarmPending] = useState(false)
  const [isBreedPending, setIsBreedPending] = useState(false)
  const [isSavingAnimal, setIsSavingAnimal] = useState(false)
  const [isSavingLot, setIsSavingLot] = useState(false)
  const [isCompletionDialogOpen, setIsCompletionDialogOpen] = useState(false)
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(
    onboardingState.completed
  )

  const farmNameById = useMemo(() => {
    return new Map(farmOptions.map((farm) => [farm.id, farm.name]))
  }, [farmOptions])

  const breedNameById = useMemo(() => {
    return new Map(breedOptions.map((breed) => [breed.id, breed.name]))
  }, [breedOptions])

  const breedItemsBySpecies = useMemo(() => {
    const itemsBySpecies = new Map<AnimalSpecies, SelectItemOption<string>[]>()

    animalSpecies.forEach((species) => {
      itemsBySpecies.set(species, [
        { label: "Selecione uma raça", value: noBreedValue },
      ])
    })

    breedOptions.forEach((breed) => {
      itemsBySpecies.get(breed.species)?.push({
        label: breed.name,
        value: breed.id,
      })
    })

    animalSpecies.forEach((species) => {
      itemsBySpecies.get(species)?.push({
        label: "Criar nova raça",
        value: createBreedValue,
      })
    })

    return itemsBySpecies
  }, [breedOptions])

  const farmItems = useMemo(
    () => [
      { label: "Sem vínculo", value: noFarmValue },
      ...farmOptions.map((farm) => ({ label: farm.name, value: farm.id })),
      { label: "Criar nova fazenda", value: createFarmValue },
    ],
    [farmOptions]
  )

  const animalBreedItems =
    breedItemsBySpecies.get(animalDraft.species) ?? [
      { label: "Selecione uma raça", value: noBreedValue },
    ]
  const lotBreedItems =
    breedItemsBySpecies.get(lotDraft.species) ?? [
      { label: "Selecione uma raça", value: noBreedValue },
    ]
  const editAnimalBreedItems = useMemo(
    () =>
      breedItemsBySpecies.get(editAnimalDraft.species) ?? [
        { label: "Selecione uma raça", value: noBreedValue },
      ],
    [breedItemsBySpecies, editAnimalDraft.species]
  )
  const editLotBreedItems = useMemo(
    () =>
      breedItemsBySpecies.get(editLotDraft.species) ?? [
        { label: "Selecione uma raça", value: noBreedValue },
      ],
    [breedItemsBySpecies, editLotDraft.species]
  )

  const totalLotAnimals = useMemo(
    () => lots.reduce((total, lot) => total + lot.quantity, 0),
    [lots]
  )

  const animalInitialCost = positiveProduct([
    animalDraft.weight_kg,
    animalDraft.price_per_kg,
  ])
  const lotInitialCost = positiveProduct([
    lotDraft.quantity,
    lotDraft.entry_weight_kg,
    lotDraft.price_per_kg,
  ])

  const filteredAnimals = useMemo(() => {
    const term = animalSearch.trim().toLowerCase()
    if (!term) return animals
    return animals.filter(
      (a) =>
        a.tag.toLowerCase().includes(term) ||
        (a.dia ?? "").toLowerCase().includes(term) ||
        (a.farm_id ? (farmNameById.get(a.farm_id) ?? "").toLowerCase().includes(term) : false) ||
        animalSpeciesLabels[a.species].toLowerCase().includes(term)
    )
  }, [animals, animalSearch, farmNameById])

  const filteredLots = useMemo(() => {
    const term = lotSearch.trim().toLowerCase()
    if (!term) return lots
    return lots.filter(
      (l) =>
        l.name.toLowerCase().includes(term) ||
        (l.farm_id ? (farmNameById.get(l.farm_id) ?? "").toLowerCase().includes(term) : false) ||
        animalSpeciesLabels[l.species].toLowerCase().includes(term)
    )
  }, [lots, lotSearch, farmNameById])

  const animalPageCount = getPageCount(filteredAnimals.length)
  const lotPageCount = getPageCount(filteredLots.length)
  const safeAnimalPage = Math.min(animalPage, animalPageCount)
  const safeLotPage = Math.min(lotPage, lotPageCount)
  const visibleAnimals = pagedItems(filteredAnimals, safeAnimalPage)
  const visibleLots = pagedItems(filteredLots, safeLotPage)
  const shouldFinishOnboardingAfterFirstHerd =
    !hasCompletedOnboarding &&
    farmOptions.length > 0 &&
    onboardingState.counts.animals + onboardingState.counts.lots === 0

  function resetAnimalForm() {
    setAnimalDraft(animalDraftForFarm(selectedFarmId))
    setError(null)
  }

  function resetLotForm() {
    setLotDraft(lotDraftForFarm(selectedFarmId))
    setError(null)
  }

  function openFarmDialog(target: FormTarget) {
    setFarmDraft(emptyFarmDraft)
    setFarmError(null)
    setQuickFarmTarget(target)
    setIsFarmDialogOpen(true)
  }

  function closeFarmDialog() {
    setIsFarmDialogOpen(false)
    setFarmError(null)
    setQuickFarmTarget(null)
  }

  function openBreedDialog(target: FormTarget, species: AnimalSpecies) {
    setBreedDraft({ ...emptyBreedDraft, species })
    setBreedError(null)
    setQuickBreedTarget(target)
    setIsBreedDialogOpen(true)
  }

  function closeBreedDialog() {
    setIsBreedDialogOpen(false)
    setBreedError(null)
    setQuickBreedTarget(null)
  }

  function startEditAnimal(animal: Animal) {
    setEditAnimalDraft(animalToDraft(animal))
    setEditingAnimal(animal)
  }

  function startEditLot(lot: AnimalLot) {
    setEditLotDraft(lotToDraft(lot))
    setEditingLot(lot)
  }

  function handleModeChange(value: unknown) {
    if (value === "single" || value === "lot") {
      setMode(value)
      setError(null)
    }
  }

  function breedName(breedId: string | null | undefined): string {
    if (!breedId) {
      return "Raça não informada"
    }

    return breedNameById.get(breedId) ?? "Raça removida"
  }

  function selectFarmForTarget(target: FormTarget | null, farmId: string) {
    if (target === "animal") {
      setAnimalDraft((current) => ({ ...current, farm_id: farmId }))
      return
    }

    if (target === "lot") {
      setLotDraft((current) => ({ ...current, farm_id: farmId }))
      return
    }

    if (target === "edit-animal") {
      setEditAnimalDraft((current) => ({ ...current, farm_id: farmId }))
      return
    }

    if (target === "edit-lot") {
      setEditLotDraft((current) => ({ ...current, farm_id: farmId }))
    }
  }

  function selectBreedForTarget(
    target: FormTarget | null,
    breedId: string,
    species: AnimalSpecies
  ) {
    if (target === "animal") {
      setAnimalDraft((current) => ({ ...current, breed_id: breedId, species }))
      return
    }

    if (target === "lot") {
      setLotDraft((current) => ({ ...current, breed_id: breedId, species }))
      return
    }

    if (target === "edit-animal") {
      setEditAnimalDraft((current) => ({ ...current, breed_id: breedId, species }))
      return
    }

    if (target === "edit-lot") {
      setEditLotDraft((current) => ({ ...current, breed_id: breedId, species }))
    }
  }

  function handleFarmSelect(target: FormTarget, value: string) {
    if (value === createFarmValue) {
      openFarmDialog(target)
      return
    }

    selectFarmForTarget(target, value)
  }

  function handleBreedSelect(
    target: FormTarget,
    species: AnimalSpecies,
    value: string
  ) {
    if (value === createBreedValue) {
      openBreedDialog(target, species)
      return
    }

    selectBreedForTarget(target, value, species)
  }

  async function finishOnboardingAfterFirstHerd() {
    if (!shouldFinishOnboardingAfterFirstHerd) {
      return
    }

    setHasCompletedOnboarding(true)

    if (onboardingState.canPersist) {
      try {
        const response = await fetch("/api/onboarding", {
          body: JSON.stringify({ action: "complete" }),
          headers: { "Content-Type": "application/json" },
          method: "PATCH",
        })
        const body = await readResponseJson(response)

        if (!response.ok) {
          toast.error(
            apiErrorMessage(body, "Nao foi possivel concluir o onboarding.")
          )
        }
      } catch {
        toast.error("Nao foi possivel conectar a API de onboarding.")
      }
    }

    setIsCompletionDialogOpen(true)
    router.refresh()
  }

  async function handleFarmSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFarmError(null)
    setIsFarmPending(true)

    const payload = {
      area_hectares: Number(farmDraft.area_hectares),
      culture_type: farmDraft.culture_type,
      location: farmDraft.location,
      name: farmDraft.name,
    }

    try {
      const response = await fetch("/api/farms", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível salvar a fazenda.")
        setFarmError(message)
        toast.error(message)
        return
      }

      const parsed = farmResponseSchema.safeParse(body)

      if (!parsed.success) {
        const message = "A API retornou uma fazenda em formato inesperado."
        setFarmError(message)
        toast.error(message)
        return
      }

      const newFarm = parsed.data.farm
      setFarmOptions((current) => [newFarm, ...current])
      selectFarmForTarget(quickFarmTarget, newFarm.id)

      setFarmDraft(emptyFarmDraft)
      closeFarmDialog()
      toast.success("Fazenda cadastrada e selecionada.")
    } catch {
      const message = "Não foi possível conectar a API de fazendas."
      setFarmError(message)
      toast.error(message)
    } finally {
      setIsFarmPending(false)
    }
  }

  async function handleBreedSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBreedError(null)
    setIsBreedPending(true)

    const payload = {
      name: breedDraft.name,
      species: breedDraft.species,
    }

    try {
      const response = await fetch("/api/animal-breeds", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível salvar a raça.")
        setBreedError(message)
        toast.error(message)
        return
      }

      const parsed = animalBreedResponseSchema.safeParse(body)

      if (!parsed.success) {
        const message = "A API retornou uma raça em formato inesperado."
        setBreedError(message)
        toast.error(message)
        return
      }

      const newBreed = parsed.data.breed
      setBreedOptions((current) =>
        [newBreed, ...current].sort(
          (a, b) =>
            a.species.localeCompare(b.species, "pt-BR") ||
            a.name.localeCompare(b.name, "pt-BR")
        )
      )
      selectBreedForTarget(quickBreedTarget, newBreed.id, newBreed.species)

      setBreedDraft(emptyBreedDraft)
      closeBreedDialog()
      toast.success("Raça cadastrada e selecionada.")
    } catch {
      const message = "Não foi possível conectar a API de raças."
      setBreedError(message)
      toast.error(message)
    } finally {
      setIsBreedPending(false)
    }
  }

  async function handleAnimalSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (animalDraft.breed_id === noBreedValue) {
      setError("Selecione uma raça cadastrada para o animal.")
      return
    }

    setIsAnimalPending(true)
    const payload = animalPayloadFromDraft(animalDraft)

    try {
      const response = await fetch("/api/animals", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })

      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Não foi possível salvar o animal."))
        return
      }

      const parsed = animalResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou um animal em formato inesperado.")
        return
      }

      setAnimals((current) => [parsed.data.animal, ...current])
      resetAnimalForm()
      setAnimalPage(1)
      toast.success("Animal cadastrado com sucesso.")
      await finishOnboardingAfterFirstHerd()
    } catch {
      setError("Não foi possível conectar a API de animais.")
      toast.error("Não foi possível conectar a API de animais.")
    } finally {
      setIsAnimalPending(false)
    }
  }

  async function handleLotSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (lotDraft.breed_id === noBreedValue) {
      setError("Selecione uma raça cadastrada para o lote.")
      return
    }

    setIsLotPending(true)
    const payload = lotPayloadFromDraft(lotDraft)

    try {
      const response = await fetch("/api/animal-lots", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })

      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Não foi possível salvar o lote."))
        return
      }

      const parsed = animalLotCreateResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou um lote em formato inesperado.")
        return
      }

      setLots((current) => [parsed.data.lot, ...current])
      setLotPage(1)

      if (parsed.data.animals?.length) {
        setAnimals((current) => [...parsed.data.animals!, ...current])
        setAnimalPage(1)
      }

      toast.success("Lote cadastrado e animais individuais gerados.")
      resetLotForm()
      await finishOnboardingAfterFirstHerd()
    } catch {
      setError("Não foi possível conectar a API de lotes.")
      toast.error("Não foi possível conectar a API de lotes.")
    } finally {
      setIsLotPending(false)
    }
  }

  async function handleSaveAnimal() {
    if (!editingAnimal) return

    if (editAnimalDraft.breed_id === noBreedValue) {
      toast.error("Selecione uma raça cadastrada para o animal.")
      return
    }

    setIsSavingAnimal(true)

    try {
      const response = await fetch(`/api/animals/${editingAnimal.id}`, {
        body: JSON.stringify(animalPayloadFromDraft(editAnimalDraft)),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível atualizar o animal.")
        toast.error(message)
        return
      }

      const parsed = animalResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error("A API retornou um animal em formato inesperado.")
        return
      }

      setAnimals((current) =>
        current.map((animal) =>
          animal.id === parsed.data.animal.id ? parsed.data.animal : animal
        )
      )
      setEditingAnimal(null)
      toast.success("Animal atualizado com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de animais.")
    } finally {
      setIsSavingAnimal(false)
    }
  }

  async function handleSaveLot() {
    if (!editingLot) return

    if (editLotDraft.breed_id === noBreedValue) {
      toast.error("Selecione uma raça cadastrada para o lote.")
      return
    }

    setIsSavingLot(true)

    try {
      const response = await fetch(`/api/animal-lots/${editingLot.id}`, {
        body: JSON.stringify(lotPayloadFromDraft(editLotDraft)),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível atualizar o lote.")
        toast.error(message)
        return
      }

      const parsed = animalLotResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error("A API retornou um lote em formato inesperado.")
        return
      }

      setLots((current) =>
        current.map((lot) =>
          lot.id === parsed.data.lot.id ? parsed.data.lot : lot
        )
      )
      setEditingLot(null)
      toast.success("Lote atualizado com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de lotes.")
    } finally {
      setIsSavingLot(false)
    }
  }

  async function deleteAnimal(animal: Animal) {
    try {
      const response = await fetch(`/api/animals/${animal.id}`, {
        method: "DELETE",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível remover o animal.")
        toast.error(message)
        return
      }

      setAnimals((current) => current.filter((item) => item.id !== animal.id))
      if (editingAnimal?.id === animal.id) setEditingAnimal(null)
      toast.success("Animal removido com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de animais.")
    }
  }

  async function deleteLot(lot: AnimalLot) {
    try {
      const response = await fetch(`/api/animal-lots/${lot.id}`, {
        method: "DELETE",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível remover o lote.")
        toast.error(message)
        return
      }

      setLots((current) => current.filter((item) => item.id !== lot.id))
      if (editingLot?.id === lot.id) setEditingLot(null)
      toast.success("Lote removido com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de lotes.")
    }
  }

  return {
    router,
    canWrite,
    mode,
    handleModeChange,
    animals,
    lots,
    animalDraft,
    setAnimalDraft,
    lotDraft,
    setLotDraft,
    farmDraft,
    setFarmDraft,
    breedDraft,
    setBreedDraft,
    editingAnimal,
    setEditingAnimal,
    editingLot,
    setEditingLot,
    editAnimalDraft,
    setEditAnimalDraft,
    editLotDraft,
    setEditLotDraft,
    error,
    farmError,
    breedError,
    isFarmDialogOpen,
    setIsFarmDialogOpen,
    closeFarmDialog,
    isBreedDialogOpen,
    setIsBreedDialogOpen,
    closeBreedDialog,
    setAnimalPage,
    setLotPage,
    animalSearch,
    setAnimalSearch,
    lotSearch,
    setLotSearch,
    isAnimalPending,
    isLotPending,
    isFarmPending,
    isBreedPending,
    isSavingAnimal,
    isSavingLot,
    isCompletionDialogOpen,
    setIsCompletionDialogOpen,
    farmNameById,
    breedName,
    animalBreedItems,
    lotBreedItems,
    editAnimalBreedItems,
    editLotBreedItems,
    farmItems,
    totalLotAnimals,
    animalInitialCost,
    lotInitialCost,
    filteredAnimals,
    filteredLots,
    safeAnimalPage,
    safeLotPage,
    visibleAnimals,
    visibleLots,
    handleFarmSelect,
    handleBreedSelect,
    handleFarmSubmit,
    handleBreedSubmit,
    handleAnimalSubmit,
    handleLotSubmit,
    handleSaveAnimal,
    handleSaveLot,
    deleteAnimal,
    deleteLot,
    startEditAnimal,
    startEditLot,
  }
}
