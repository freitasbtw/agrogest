"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ActivityIcon,
  BeefIcon,
  CheckIcon,
  LayersIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { ConfirmAction } from "@/components/confirm-action"
import {
  SelectField,
  type SelectFieldOption as SelectItemOption,
} from "@/components/shared/select-field"
import { EmptyState } from "@/components/ui/empty-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CurrencyInput } from "@/components/ui/currency-input"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  animalHealthStatusLabels,
  animalHealthStatuses,
  animalBreedResponseSchema,
  animalLotAgeRangeLabels,
  animalLotAgeRanges,
  animalLotCreateResponseSchema,
  animalLotEntryTypeLabels,
  animalLotEntryTypes,
  animalLotResponseSchema,
  animalLotSexLabels,
  animalLotSexes,
  animalResponseSchema,
  animalSpecies,
  animalSpeciesLabels,
  cultureTypeLabels,
  cultureTypes,
  farmResponseSchema,
} from "@/lib/schemas/agro"
import type { OnboardingState } from "@/lib/data/onboarding"
import type {
  Animal,
  AnimalBreed,
  AnimalHealthStatus,
  AnimalLot,
  AnimalLotAgeRange,
  AnimalLotEntryType,
  AnimalLotSex,
  AnimalSpecies,
  CultureType,
  Farm,
} from "@/lib/supabase/database.types"

type AnimalsManagerProps = {
  breeds: AnimalBreed[]
  canWrite?: boolean
  farms: Farm[]
  initialAnimals: Animal[]
  initialLots: AnimalLot[]
  onboardingState: OnboardingState
  selectedFarmId?: string | null
}

type EntryMode = "single" | "lot"

type AnimalDraft = {
  age_range: AnimalLotAgeRange
  breed_id: string
  dia: string
  entry_date: string
  entry_type: AnimalLotEntryType
  farm_id: string
  gta: string
  health_status: AnimalHealthStatus
  invoice_number: string
  price_per_kg: string
  species: AnimalSpecies
  tag: string
  weight_kg: string
}

type AnimalLotDraft = {
  age_range: AnimalLotAgeRange
  breed_id: string
  entry_date: string
  entry_type: AnimalLotEntryType
  entry_weight_kg: string
  farm_id: string
  gta: string
  health_status: AnimalHealthStatus
  invoice_number: string
  name: string
  price_per_kg: string
  quantity: string
  sex: AnimalLotSex
  species: AnimalSpecies
}

type FarmDraft = {
  area_hectares: string
  culture_type: CultureType
  location: string
  name: string
}

type BreedDraft = {
  name: string
  species: AnimalSpecies
}

type FormTarget = "animal" | "lot" | "edit-animal" | "edit-lot"

const noFarmValue = "sem-vinculo"
const noBreedValue = "selecione-raca"
const createFarmValue = "criar-nova-fazenda"
const createBreedValue = "criar-nova-raca"

const emptyAnimalDraft: AnimalDraft = {
  age_range: "0_4",
  breed_id: noBreedValue,
  dia: "",
  entry_date: "",
  entry_type: "compra",
  farm_id: noFarmValue,
  gta: "",
  health_status: "saudavel",
  invoice_number: "",
  price_per_kg: "",
  species: "bovino",
  tag: "",
  weight_kg: "",
}

const emptyLotDraft: AnimalLotDraft = {
  age_range: "0_4",
  breed_id: noBreedValue,
  entry_date: "",
  entry_type: "compra",
  entry_weight_kg: "",
  farm_id: noFarmValue,
  gta: "",
  health_status: "saudavel",
  invoice_number: "",
  name: "",
  price_per_kg: "",
  quantity: "",
  sex: "misto",
  species: "bovino",
}

function animalDraftForFarm(farmId: string | null | undefined): AnimalDraft {
  return {
    ...emptyAnimalDraft,
    farm_id: farmId ?? noFarmValue,
  }
}

function lotDraftForFarm(farmId: string | null | undefined): AnimalLotDraft {
  return {
    ...emptyLotDraft,
    farm_id: farmId ?? noFarmValue,
  }
}

const emptyFarmDraft: FarmDraft = {
  area_hectares: "",
  culture_type: "recria_engorda",
  location: "",
  name: "",
}

const emptyBreedDraft: BreedDraft = {
  name: "",
  species: "bovino",
}

const speciesItems = animalSpecies.map((species) => ({
  label: animalSpeciesLabels[species],
  value: species,
}))

const sexItems = animalLotSexes.map((sex) => ({
  label: animalLotSexLabels[sex],
  value: sex,
}))

const entryTypeItems = animalLotEntryTypes.map((type) => ({
  label: animalLotEntryTypeLabels[type],
  value: type,
}))

const ageRangeItems = animalLotAgeRanges.map((range) => ({
  label: `${animalLotAgeRangeLabels[range]} meses`,
  value: range,
}))

const healthStatusItems = animalHealthStatuses.map((status) => ({
  label: animalHealthStatusLabels[status],
  value: status,
}))

const cultureItems = cultureTypes.map((type) => ({
  label: cultureTypeLabels[type],
  value: type,
}))

const tablePageSize = 8

type PageToken = number | "ellipsis"

function animalToDraft(animal: Animal): AnimalDraft {
  return {
    age_range: animal.age_range ?? "0_4",
    breed_id: animal.breed_id ?? noBreedValue,
    dia: animal.dia ?? "",
    entry_date: animal.entry_date ?? "",
    entry_type: animal.entry_type ?? "compra",
    farm_id: animal.farm_id ?? noFarmValue,
    gta: animal.gta ?? "",
    health_status: animal.health_status,
    invoice_number: animal.invoice_number ?? "",
    price_per_kg: String(animal.price_per_kg),
    species: animal.species,
    tag: animal.tag,
    weight_kg: String(animal.weight_kg),
  }
}

function lotToDraft(lot: AnimalLot): AnimalLotDraft {
  return {
    age_range: lot.age_range ?? "0_4",
    breed_id: lot.breed_id ?? noBreedValue,
    entry_date: lot.entry_date,
    entry_type: lot.entry_type,
    entry_weight_kg:
      typeof lot.entry_weight_kg === "number" ? String(lot.entry_weight_kg) : "",
    farm_id: lot.farm_id ?? noFarmValue,
    gta: lot.gta ?? "",
    health_status: lot.health_status,
    invoice_number: lot.invoice_number ?? "",
    name: lot.name,
    price_per_kg: String(lot.price_per_kg),
    quantity: String(lot.quantity),
    sex: lot.sex,
    species: lot.species,
  }
}

function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "Sem data"
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`))
}

function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)
}

function formatWeight(value: number | null | undefined): string {
  if (typeof value !== "number") {
    return "Não informado"
  }

  return `${formatNumber(value)} kg`
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    style: "currency",
  }).format(value)
}

function positiveProduct(values: string[]): number {
  const numbers = values.map((value) => Number(value))

  if (numbers.some((value) => !Number.isFinite(value) || value <= 0)) {
    return 0
  }

  return numbers.reduce((total, value) => total * value, 1)
}

function optionalText(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function displayDia(value: string | null): string {
  return value ?? "DIA pendente"
}

function ageRangeLabel(value: AnimalLotAgeRange | null | undefined): string {
  return value ? `${animalLotAgeRangeLabels[value]} meses` : "Idade não informada"
}

function statusVariant(status: AnimalHealthStatus): "destructive" | "secondary" {
  return status === "tratamento" || status === "quarentena"
    ? "destructive"
    : "secondary"
}

function getPageCount(totalItems: number): number {
  return Math.max(1, Math.ceil(totalItems / tablePageSize))
}

function pageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages: PageToken[] = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) {
    pages.push("ellipsis")
  }

  for (let page = start; page <= end; page += 1) {
    pages.push(page)
  }

  if (end < totalPages - 1) {
    pages.push("ellipsis")
  }

  pages.push(totalPages)
  return pages
}

function pagedItems<T>(items: T[], currentPage: number): T[] {
  const start = (currentPage - 1) * tablePageSize
  return items.slice(start, start + tablePageSize)
}

function PaginationControls({
  currentPage,
  onPageChange,
  totalItems,
}: {
  currentPage: number
  onPageChange: (page: number) => void
  totalItems: number
}) {
  const totalPages = getPageCount(totalItems)

  if (totalPages <= 1) {
    return null
  }

  const firstVisible = (currentPage - 1) * tablePageSize + 1
  const lastVisible = Math.min(currentPage * tablePageSize, totalItems)

  function changePage(page: number) {
    onPageChange(Math.min(Math.max(page, 1), totalPages))
  }

  function handlePageClick(
    event: React.MouseEvent<HTMLAnchorElement>,
    page: number
  ) {
    event.preventDefault()
    changePage(page)
  }

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row">
      <span className="text-sm text-muted-foreground">
        Exibindo {firstVisible}-{lastVisible} de {totalItems}
      </span>
      <Pagination className="mx-0 w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              aria-disabled={currentPage === 1}
              className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
              href="#"
              onClick={(event) => handlePageClick(event, currentPage - 1)}
              text="Anterior"
            />
          </PaginationItem>
          {pageTokens(currentPage, totalPages).map((page, index) => (
            <PaginationItem key={`${page}-${index}`}>
              {page === "ellipsis" ? (
                <PaginationEllipsis />
              ) : (
                <PaginationLink
                  href="#"
                  isActive={page === currentPage}
                  onClick={(event) => handlePageClick(event, page)}
                >
                  {page}
                </PaginationLink>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              aria-disabled={currentPage === totalPages}
              className={
                currentPage === totalPages ? "pointer-events-none opacity-50" : ""
              }
              href="#"
              onClick={(event) => handlePageClick(event, currentPage + 1)}
              text="Proxima"
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}

export function AnimalsManager({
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
        { label: "Selecione uma raca", value: noBreedValue },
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
        label: "Criar nova raca",
        value: createBreedValue,
      })
    })

    return itemsBySpecies
  }, [breedOptions])

  const farmItems = useMemo(
    () => [
      { label: "Sem vinculo", value: noFarmValue },
      ...farmOptions.map((farm) => ({ label: farm.name, value: farm.id })),
      { label: "Criar nova fazenda", value: createFarmValue },
    ],
    [farmOptions]
  )

  const animalBreedItems =
    breedItemsBySpecies.get(animalDraft.species) ?? [
      { label: "Selecione uma raca", value: noBreedValue },
    ]
  const lotBreedItems =
    breedItemsBySpecies.get(lotDraft.species) ?? [
      { label: "Selecione uma raca", value: noBreedValue },
    ]
  const editAnimalBreedItems = useMemo(
    () =>
      breedItemsBySpecies.get(editAnimalDraft.species) ?? [
        { label: "Selecione uma raca", value: noBreedValue },
      ],
    [breedItemsBySpecies, editAnimalDraft.species]
  )
  const editLotBreedItems = useMemo(
    () =>
      breedItemsBySpecies.get(editLotDraft.species) ?? [
        { label: "Selecione uma raca", value: noBreedValue },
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

  function animalPayloadFromDraft(draft: AnimalDraft) {
    return {
      age_range: draft.age_range,
      breed_id: draft.breed_id,
      dia: optionalText(draft.dia),
      entry_date: draft.entry_date,
      entry_type: draft.entry_type,
      farm_id: draft.farm_id === noFarmValue ? null : draft.farm_id,
      gta: optionalText(draft.gta),
      health_status: draft.health_status,
      invoice_number: optionalText(draft.invoice_number),
      price_per_kg: Number(draft.price_per_kg),
      species: draft.species,
      tag: draft.tag,
      weight_kg: Number(draft.weight_kg),
    }
  }

  function lotPayloadFromDraft(draft: AnimalLotDraft) {
    return {
      age_range: draft.age_range,
      breed_id: draft.breed_id,
      entry_date: draft.entry_date,
      entry_type: draft.entry_type,
      entry_weight_kg: Number(draft.entry_weight_kg),
      farm_id: draft.farm_id === noFarmValue ? null : draft.farm_id,
      gta: optionalText(draft.gta),
      health_status: draft.health_status,
      invoice_number: optionalText(draft.invoice_number),
      name: draft.name,
      price_per_kg: Number(draft.price_per_kg),
      quantity: Number(draft.quantity),
      sex: draft.sex,
      species: draft.species,
    }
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

  async function handleFarmSubmit(event: React.FormEvent<HTMLFormElement>) {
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
        const message = apiErrorMessage(body, "NÃ£o foi possÃ­vel salvar a fazenda.")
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
      const message = "NÃ£o foi possÃ­vel conectar a API de fazendas."
      setFarmError(message)
      toast.error(message)
    } finally {
      setIsFarmPending(false)
    }
  }

  async function handleBreedSubmit(event: React.FormEvent<HTMLFormElement>) {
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
        const message = apiErrorMessage(body, "NÃ£o foi possÃ­vel salvar a raÃ§a.")
        setBreedError(message)
        toast.error(message)
        return
      }

      const parsed = animalBreedResponseSchema.safeParse(body)

      if (!parsed.success) {
        const message = "A API retornou uma raÃ§a em formato inesperado."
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
      toast.success("RaÃ§a cadastrada e selecionada.")
    } catch {
      const message = "NÃ£o foi possÃ­vel conectar a API de raÃ§as."
      setBreedError(message)
      toast.error(message)
    } finally {
      setIsBreedPending(false)
    }
  }

  async function handleAnimalSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (animalDraft.breed_id === noBreedValue) {
      setError("Selecione uma raca cadastrada para o animal.")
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

  async function handleLotSubmit(event: React.FormEvent<HTMLFormElement>) {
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

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={mode} onValueChange={handleModeChange}>
        <TabsList className="w-full justify-stretch sm:w-fit">
          <TabsTrigger className="flex-1 px-3 sm:flex-none" value="single">
            <BeefIcon data-icon="inline-start" />
            Animal unico
          </TabsTrigger>
          <TabsTrigger className="flex-1 px-3 sm:flex-none" value="lot">
            <ActivityIcon data-icon="inline-start" />
            Lote
          </TabsTrigger>
        </TabsList>

        <TabsContent value="single">
          <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
            <Card className="order-2 xl:order-1">
              <CardHeader>
                <CardTitle>Novo animal individual</CardTitle>
                <CardDescription>
                  Cadastre um animal avulso por entrada, raca, peso e custo.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form className="flex flex-col gap-5" onSubmit={handleAnimalSubmit}>
                  {error && mode === "single" && (
                    <Alert variant="destructive">
                      <AlertTitle>Erro no cadastro</AlertTitle>
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  <FieldGroup>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="animal-dia">DIA</FieldLabel>
                        <Input
                          id="animal-dia"
                          maxLength={80}
                          onChange={(event) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              dia: event.target.value,
                            }))
                          }
                          value={animalDraft.dia}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="animal-tag">Identificacao</FieldLabel>
                        <Input
                          id="animal-tag"
                          maxLength={80}
                          onChange={(event) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              tag: event.target.value,
                            }))
                          }
                          required
                          value={animalDraft.tag}
                        />
                      </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="animal-gta">GTA</FieldLabel>
                        <Input
                          id="animal-gta"
                          maxLength={80}
                          onChange={(event) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              gta: event.target.value,
                            }))
                          }
                          value={animalDraft.gta}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="animal-invoice">
                          Nota Fiscal
                        </FieldLabel>
                        <Input
                          id="animal-invoice"
                          maxLength={80}
                          onChange={(event) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              invoice_number: event.target.value,
                            }))
                          }
                          value={animalDraft.invoice_number}
                        />
                      </Field>
                    </div>
                    <SelectField
                      items={farmItems}
                      label="Fazenda"
                      onValueChange={(value) => handleFarmSelect("animal", value)}
                      value={animalDraft.farm_id}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <SelectField
                        items={speciesItems}
                        label="Especie"
                        onValueChange={(value) =>
                          setAnimalDraft((current) => ({
                            ...current,
                            breed_id: noBreedValue,
                            species: value,
                          }))
                        }
                        value={animalDraft.species}
                      />
                      <SelectField
                        items={animalBreedItems}
                        label="Raca"
                        onValueChange={(value) =>
                          handleBreedSelect("animal", animalDraft.species, value)
                        }
                        value={animalDraft.breed_id}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <SelectField
                        items={entryTypeItems}
                        label="Tipo de entrada"
                        onValueChange={(value) =>
                          setAnimalDraft((current) => ({
                            ...current,
                            entry_type: value,
                          }))
                        }
                        value={animalDraft.entry_type}
                      />
                      <Field>
                        <FieldLabel htmlFor="animal-entry-date">
                          Data de entrada
                        </FieldLabel>
                        <Input
                          id="animal-entry-date"
                          onChange={(event) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              entry_date: event.target.value,
                            }))
                          }
                          required
                          type="date"
                          value={animalDraft.entry_date}
                        />
                      </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <SelectField
                        items={ageRangeItems}
                        label="Idade em meses"
                        onValueChange={(value) =>
                          setAnimalDraft((current) => ({
                            ...current,
                            age_range: value,
                          }))
                        }
                        value={animalDraft.age_range}
                      />
                      <SelectField
                        items={healthStatusItems}
                        label="Status de saude"
                        onValueChange={(value) =>
                          setAnimalDraft((current) => ({
                            ...current,
                            health_status: value,
                          }))
                        }
                        value={animalDraft.health_status}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="animal-weight">
                          Peso de entrada em kg
                        </FieldLabel>
                        <Input
                          id="animal-weight"
                          min="0.01"
                          onChange={(event) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              weight_kg: event.target.value,
                            }))
                          }
                          required
                          step="0.01"
                          type="number"
                          value={animalDraft.weight_kg}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="animal-price-per-kg">
                          Preco por kg vivo
                        </FieldLabel>
                        <CurrencyInput
                          id="animal-price-per-kg"
                          onChange={(value) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              price_per_kg: value,
                            }))
                          }
                          placeholder="R$ 0,00"
                          required
                          value={animalDraft.price_per_kg}
                        />
                      </Field>
                    </div>
                  </FieldGroup>
                  <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-muted-foreground">
                      Custo inicial: {formatCurrency(animalInitialCost)}
                    </div>
                    <Button disabled={!canWrite || isAnimalPending} type="submit">
                      {isAnimalPending ? (
                        <LoaderCircleIcon data-icon="inline-start" />
                      ) : (
                        <PlusIcon data-icon="inline-start" />
                      )}
                      Cadastrar
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="order-1 min-w-0 xl:order-2">
              <CardHeader>
                <CardTitle>Animais individuais</CardTitle>
                <CardDescription>
                  {formatInteger(animals.length)} animais cadastrados.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="relative max-w-xs">
                  <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    className="pl-8"
                    onChange={(e) => {
                      setAnimalSearch(e.target.value)
                      setAnimalPage(1)
                    }}
                    placeholder="Buscar por tag, DIA, especie..."
                    type="search"
                    value={animalSearch}
                  />
                </div>
                <div className="overflow-x-auto">
                  <Table className="min-w-[720px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Animal</TableHead>
                        <TableHead>Fazenda</TableHead>
                        <TableHead>Entrada</TableHead>
                        <TableHead>Perfil</TableHead>
                        <TableHead className="hidden md:table-cell">Documentos</TableHead>
                        <TableHead className="text-right">Peso / Custo</TableHead>
                        <TableHead className="w-20" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {animals.length > 0 ? (
                        visibleAnimals.map((animal) => (
                          <TableRow key={animal.id}>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <span className="font-medium">
                                  {displayDia(animal.dia)}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {animal.tag}
                                </span>
                                <Badge variant={statusVariant(animal.health_status)}>
                                  {animalHealthStatusLabels[animal.health_status]}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell>
                              {animal.farm_id
                                ? farmNameById.get(animal.farm_id) ?? "Fazenda removida"
                                : "Sem vinculo"}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <Badge variant="secondary">
                                  {animalLotEntryTypeLabels[animal.entry_type]}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {formatDate(animal.entry_date)}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <span>{animalSpeciesLabels[animal.species]}</span>
                                <span className="text-xs text-muted-foreground">
                                  {breedName(animal.breed_id)}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {ageRangeLabel(animal.age_range)}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <div className="flex flex-col gap-1">
                                <span>{animal.gta ?? "GTA pendente"}</span>
                                <span className="text-xs text-muted-foreground">
                                  NF {animal.invoice_number ?? "pendente"}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex flex-col gap-1">
                                <span>{formatWeight(animal.weight_kg)}</span>
                                <span>{formatCurrency(animal.initial_cost)}</span>
                                <span className="text-xs text-muted-foreground">
                                  {formatCurrency(animal.price_per_kg)}/kg
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  onClick={() => startEditAnimal(animal)}
                                  size="icon"
                                  title="Editar"
                                  variant="ghost"
                                >
                                  <PencilIcon aria-hidden="true" className="size-4" />
                                </Button>
                                <ConfirmAction
                                  confirmLabel="Remover"
                                  description={`O animal ${displayDia(animal.dia)} sera removido do cadastro.`}
                                  onConfirm={() => deleteAnimal(animal)}
                                  title="Remover animal?"
                                >
                                  <Button
                                    size="icon"
                                    title="Remover"
                                    variant="ghost"
                                  >
                                    <Trash2Icon aria-hidden="true" className="size-4 text-destructive" />
                                  </Button>
                                </ConfirmAction>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell className="text-center" colSpan={7}>
                            <EmptyState
                              description={animalSearch ? "Tente uma busca mais ampla ou limpe o filtro." : "Cadastre o primeiro animal no formulario ao lado."}
                              icon={BeefIcon}
                              title={animalSearch ? `Nenhum resultado para "${animalSearch}"` : "Nenhum animal cadastrado"}
                            />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <PaginationControls
                  currentPage={safeAnimalPage}
                  onPageChange={setAnimalPage}
                  totalItems={filteredAnimals.length}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="lot">
          <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
            <div className="order-2 flex flex-col gap-5 xl:order-1">
              <Card>
                <CardHeader>
                  <CardTitle>Novo lote</CardTitle>
                  <CardDescription>
                    Cadastre o lote e gere automaticamente um registro por animal.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form className="flex flex-col gap-5" onSubmit={handleLotSubmit}>
                    {error && mode === "lot" && (
                      <Alert variant="destructive">
                        <AlertTitle>Erro no cadastro</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="lot-name">
                          Identificacao do lote
                        </FieldLabel>
                        <Input
                          id="lot-name"
                          maxLength={80}
                          onChange={(event) =>
                            setLotDraft((current) => ({
                              ...current,
                              name: event.target.value,
                            }))
                          }
                          required
                          value={lotDraft.name}
                        />
                      </Field>
                      <SelectField
                        items={farmItems}
                        label="Fazenda"
                        onValueChange={(value) =>
                          handleFarmSelect("lot", value)
                        }
                        value={lotDraft.farm_id}
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field>
                          <FieldLabel htmlFor="lot-gta">GTA</FieldLabel>
                          <Input
                            id="lot-gta"
                            maxLength={80}
                            onChange={(event) =>
                              setLotDraft((current) => ({
                                ...current,
                                gta: event.target.value,
                              }))
                            }
                            value={lotDraft.gta}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="lot-invoice">Nota Fiscal</FieldLabel>
                          <Input
                            id="lot-invoice"
                            maxLength={80}
                            onChange={(event) =>
                              setLotDraft((current) => ({
                                ...current,
                                invoice_number: event.target.value,
                              }))
                            }
                            value={lotDraft.invoice_number}
                          />
                        </Field>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <SelectField
                          items={speciesItems}
                          label="Especie"
                          onValueChange={(value) =>
                            setLotDraft((current) => ({
                              ...current,
                              breed_id: noBreedValue,
                              species: value,
                            }))
                          }
                          value={lotDraft.species}
                        />
                        <SelectField
                          items={lotBreedItems}
                          label="Raca"
                          onValueChange={(value) =>
                            handleBreedSelect("lot", lotDraft.species, value)
                          }
                          value={lotDraft.breed_id}
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <SelectField
                          items={sexItems}
                          label="Sexo do lote"
                          onValueChange={(value) =>
                            setLotDraft((current) => ({ ...current, sex: value }))
                          }
                          value={lotDraft.sex}
                        />
                        <Field>
                          <FieldLabel htmlFor="lot-quantity">
                            Quantidade de animais
                          </FieldLabel>
                          <Input
                            id="lot-quantity"
                            min="1"
                            onChange={(event) =>
                              setLotDraft((current) => ({
                                ...current,
                                quantity: event.target.value,
                              }))
                            }
                            required
                            step="1"
                            type="number"
                            value={lotDraft.quantity}
                          />
                        </Field>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <SelectField
                          items={entryTypeItems}
                          label="Tipo de entrada"
                          onValueChange={(value) =>
                            setLotDraft((current) => ({
                              ...current,
                              entry_type: value,
                            }))
                          }
                          value={lotDraft.entry_type}
                        />
                        <SelectField
                          items={ageRangeItems}
                          label="Idade em meses"
                          onValueChange={(value) =>
                            setLotDraft((current) => ({
                              ...current,
                              age_range: value,
                            }))
                          }
                          value={lotDraft.age_range}
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field>
                          <FieldLabel htmlFor="lot-entry-date">
                            Data de entrada
                          </FieldLabel>
                          <Input
                            id="lot-entry-date"
                            onChange={(event) =>
                              setLotDraft((current) => ({
                                ...current,
                                entry_date: event.target.value,
                              }))
                            }
                            required
                            type="date"
                            value={lotDraft.entry_date}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="lot-entry-weight">
                            Peso medio de entrada em kg
                          </FieldLabel>
                          <Input
                            id="lot-entry-weight"
                            min="0.01"
                            onChange={(event) =>
                              setLotDraft((current) => ({
                                ...current,
                                entry_weight_kg: event.target.value,
                              }))
                            }
                            required
                            step="0.01"
                            type="number"
                            value={lotDraft.entry_weight_kg}
                          />
                        </Field>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field>
                          <FieldLabel htmlFor="lot-price-per-kg">
                            Preco por kg vivo
                          </FieldLabel>
                          <CurrencyInput
                            id="lot-price-per-kg"
                            onChange={(value) =>
                              setLotDraft((current) => ({
                                ...current,
                                price_per_kg: value,
                              }))
                            }
                            placeholder="R$ 0,00"
                            required
                            value={lotDraft.price_per_kg}
                          />
                        </Field>
                        <SelectField
                          items={healthStatusItems}
                          label="Status de saude"
                          onValueChange={(value) =>
                            setLotDraft((current) => ({
                              ...current,
                              health_status: value,
                            }))
                          }
                          value={lotDraft.health_status}
                        />
                      </div>
                    </FieldGroup>
                    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm text-muted-foreground">
                        Custo inicial: {formatCurrency(lotInitialCost)}
                      </div>
                      <Button disabled={!canWrite || isLotPending} type="submit">
                        {isLotPending ? (
                          <LoaderCircleIcon data-icon="inline-start" />
                        ) : (
                          <PlusIcon data-icon="inline-start" />
                        )}
                        Cadastrar
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>

            <div className="order-1 flex flex-col gap-5 xl:order-2">
              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>Lotes de animais</CardTitle>
                  <CardDescription>
                    {lots.length} lotes, {formatInteger(totalLotAnimals)} animais
                    em saldo.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="relative max-w-xs">
                    <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                    <Input
                      className="pl-8"
                      onChange={(e) => {
                        setLotSearch(e.target.value)
                        setLotPage(1)
                      }}
                      placeholder="Buscar por nome, fazenda, especie..."
                      type="search"
                      value={lotSearch}
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <Table className="min-w-[780px]">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Lote</TableHead>
                          <TableHead>Entrada</TableHead>
                          <TableHead>Perfil</TableHead>
                          <TableHead className="hidden md:table-cell">Documentos</TableHead>
                          <TableHead className="text-right">Peso medio</TableHead>
                          <TableHead className="text-right">Saldo</TableHead>
                          <TableHead className="text-right">Custo</TableHead>
                          <TableHead className="w-20" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {lots.length > 0 ? (
                          visibleLots.map((lot) => (
                            <TableRow key={lot.id}>
                              <TableCell>
                                <div className="flex flex-col gap-1">
                                  <span className="font-medium">{lot.name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {breedName(lot.breed_id)}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {lot.farm_id
                                      ? farmNameById.get(lot.farm_id) ?? "Fazenda removida"
                                      : "Sem vinculo"}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-1">
                                  <Badge variant="secondary">
                                    {animalLotEntryTypeLabels[lot.entry_type]}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDate(lot.entry_date)}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-1">
                                  <span>{animalSpeciesLabels[lot.species]}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {animalLotSexLabels[lot.sex]} /{" "}
                                    {ageRangeLabel(lot.age_range)}
                                  </span>
                                  <Badge variant={statusVariant(lot.health_status)}>
                                    {animalHealthStatusLabels[lot.health_status]}
                                  </Badge>
                                </div>
                              </TableCell>
                              <TableCell className="hidden md:table-cell">
                                <div className="flex flex-col gap-1">
                                  <span>{lot.gta ?? "GTA pendente"}</span>
                                  <span className="text-xs text-muted-foreground">
                                    NF {lot.invoice_number ?? "pendente"}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                {formatWeight(lot.entry_weight_kg)}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex flex-col gap-1">
                                  <span>{formatInteger(lot.quantity)}</span>
                                  <span className="text-xs text-muted-foreground">
                                    inicial {formatInteger(lot.initial_quantity)}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex flex-col gap-1">
                                  <span>{formatCurrency(lot.initial_cost)}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {formatCurrency(lot.price_per_kg)}/kg
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    onClick={() => startEditLot(lot)}
                                    size="icon"
                                    title="Editar"
                                    variant="ghost"
                                  >
                                    <PencilIcon aria-hidden="true" className="size-4" />
                                  </Button>
                                  <ConfirmAction
                                    confirmLabel="Remover"
                                    description={`O lote "${lot.name}" sera removido do cadastro.`}
                                    onConfirm={() => deleteLot(lot)}
                                    title="Remover lote?"
                                  >
                                    <Button
                                      size="icon"
                                      title="Remover"
                                      variant="ghost"
                                    >
                                      <Trash2Icon aria-hidden="true" className="size-4 text-destructive" />
                                    </Button>
                                  </ConfirmAction>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell className="text-center" colSpan={8}>
                              <EmptyState
                                description={lotSearch ? "Tente uma busca mais ampla ou limpe o filtro." : "Cadastre o primeiro lote no formulario ao lado."}
                                icon={LayersIcon}
                                title={lotSearch ? `Nenhum resultado para "${lotSearch}"` : "Nenhum lote cadastrado"}
                              />
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                  <PaginationControls
                    currentPage={safeLotPage}
                    onPageChange={setLotPage}
                    totalItems={filteredLots.length}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog
        onOpenChange={(open) => {
          if (open) {
            setIsFarmDialogOpen(true)
          } else {
            closeFarmDialog()
          }
        }}
        open={isFarmDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar fazenda</DialogTitle>
          </DialogHeader>
          <form className="flex flex-col gap-5" onSubmit={handleFarmSubmit}>
            {farmError && (
              <Alert variant="destructive">
                <AlertTitle>Erro no cadastro</AlertTitle>
                <AlertDescription>{farmError}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="quick-farm-name">Nome</FieldLabel>
                  <Input
                    id="quick-farm-name"
                    maxLength={120}
                    onChange={(event) =>
                      setFarmDraft((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    required
                    value={farmDraft.name}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="quick-farm-location">
                    Localizacao
                  </FieldLabel>
                  <Input
                    id="quick-farm-location"
                    maxLength={160}
                    onChange={(event) =>
                      setFarmDraft((current) => ({
                        ...current,
                        location: event.target.value,
                      }))
                    }
                    required
                    value={farmDraft.location}
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="quick-farm-area">
                    Area em hectares
                  </FieldLabel>
                  <Input
                    id="quick-farm-area"
                    min="0"
                    onChange={(event) =>
                      setFarmDraft((current) => ({
                        ...current,
                        area_hectares: event.target.value,
                      }))
                    }
                    required
                    step="0.01"
                    type="number"
                    value={farmDraft.area_hectares}
                  />
                </Field>
                <SelectField
                  items={cultureItems}
                  label="Atividade principal"
                  onValueChange={(value) =>
                    setFarmDraft((current) => ({
                      ...current,
                      culture_type: value,
                    }))
                  }
                  value={farmDraft.culture_type}
                />
              </div>
            </FieldGroup>
            <DialogFooter>
              <DialogClose disabled={isFarmPending}>Cancelar</DialogClose>
              <Button disabled={!canWrite || isFarmPending} type="submit">
                {isFarmPending ? (
                  <LoaderCircleIcon data-icon="inline-start" />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={(open) => {
          if (open) {
            setIsBreedDialogOpen(true)
          } else {
            closeBreedDialog()
          }
        }}
        open={isBreedDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar raca</DialogTitle>
          </DialogHeader>
          <form className="flex flex-col gap-5" onSubmit={handleBreedSubmit}>
            {breedError && (
              <Alert variant="destructive">
                <AlertTitle>Erro no cadastro</AlertTitle>
                <AlertDescription>{breedError}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="quick-breed-name">Nome da raca</FieldLabel>
                <Input
                  id="quick-breed-name"
                  maxLength={80}
                  onChange={(event) =>
                    setBreedDraft((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  required
                  value={breedDraft.name}
                />
              </Field>
              <SelectField
                items={speciesItems}
                label="Especie"
                onValueChange={(value) =>
                  setBreedDraft((current) => ({
                    ...current,
                    species: value,
                  }))
                }
                value={breedDraft.species}
              />
            </FieldGroup>
            <DialogFooter>
              <DialogClose disabled={isBreedPending}>Cancelar</DialogClose>
              <Button disabled={!canWrite || isBreedPending} type="submit">
                {isBreedPending ? (
                  <LoaderCircleIcon data-icon="inline-start" />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={setIsCompletionDialogOpen}
        open={isCompletionDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Onboarding concluido</DialogTitle>
          </DialogHeader>
          <div className="rounded-lg border bg-primary/5 p-4">
            <div className="flex items-start gap-3">
              <CheckIcon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-primary"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  Parabens, sua base inicial esta pronta.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Agora o AgroGest ja tem uma fazenda e o primeiro rebanho para
                  acompanhar o ciclo no dashboard.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setIsCompletionDialogOpen(false)}
              variant="outline"
            >
              Continuar cadastrando
            </Button>
            <Button onClick={() => router.push("/dashboard")}>
              Ver dashboard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Animal Dialog */}
      <Dialog
        onOpenChange={(open) => { if (!open) setEditingAnimal(null) }}
        open={editingAnimal !== null}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar animal</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>DIA</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, dia: e.target.value }))}
                  value={editAnimalDraft.dia}
                />
              </Field>
              <Field>
                <FieldLabel>Identificacao</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, tag: e.target.value }))}
                  required
                  value={editAnimalDraft.tag}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>GTA</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, gta: e.target.value }))}
                  value={editAnimalDraft.gta}
                />
              </Field>
              <Field>
                <FieldLabel>Nota Fiscal</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, invoice_number: e.target.value }))}
                  value={editAnimalDraft.invoice_number}
                />
              </Field>
            </div>
            <SelectField
              items={farmItems}
              label="Fazenda"
              onValueChange={(value) => handleFarmSelect("edit-animal", value)}
              value={editAnimalDraft.farm_id}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={speciesItems}
                label="Especie"
                onValueChange={(value) =>
                  setEditAnimalDraft((d) => ({ ...d, breed_id: noBreedValue, species: value }))
                }
                value={editAnimalDraft.species}
              />
              <SelectField
                items={editAnimalBreedItems}
                label="Raca"
                onValueChange={(value) =>
                  handleBreedSelect("edit-animal", editAnimalDraft.species, value)
                }
                value={editAnimalDraft.breed_id}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={entryTypeItems}
                label="Tipo de entrada"
                onValueChange={(value) => setEditAnimalDraft((d) => ({ ...d, entry_type: value }))}
                value={editAnimalDraft.entry_type}
              />
              <Field>
                <FieldLabel>Data de entrada</FieldLabel>
                <Input
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, entry_date: e.target.value }))}
                  required
                  type="date"
                  value={editAnimalDraft.entry_date}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={ageRangeItems}
                label="Idade em meses"
                onValueChange={(value) => setEditAnimalDraft((d) => ({ ...d, age_range: value }))}
                value={editAnimalDraft.age_range}
              />
              <SelectField
                items={healthStatusItems}
                label="Status de saude"
                onValueChange={(value) => setEditAnimalDraft((d) => ({ ...d, health_status: value }))}
                value={editAnimalDraft.health_status}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Peso de entrada em kg</FieldLabel>
                <Input
                  min="0.01"
                  onChange={(e) => setEditAnimalDraft((d) => ({ ...d, weight_kg: e.target.value }))}
                  required
                  step="0.01"
                  type="number"
                  value={editAnimalDraft.weight_kg}
                />
              </Field>
              <Field>
                <FieldLabel>Preco por kg vivo</FieldLabel>
                <CurrencyInput
                  onChange={(value) => setEditAnimalDraft((d) => ({ ...d, price_per_kg: value }))}
                  placeholder="R$ 0,00"
                  required
                  value={editAnimalDraft.price_per_kg}
                />
              </Field>
            </div>
          </FieldGroup>
          <DialogFooter>
            <DialogClose disabled={isSavingAnimal}>Cancelar</DialogClose>
            <Button disabled={!canWrite || isSavingAnimal} onClick={handleSaveAnimal}>
              {isSavingAnimal ? (
                <LoaderCircleIcon data-icon="inline-start" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Lot Dialog */}
      <Dialog
        onOpenChange={(open) => { if (!open) setEditingLot(null) }}
        open={editingLot !== null}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar lote</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel>Identificacao do lote</FieldLabel>
              <Input
                maxLength={80}
                onChange={(e) => setEditLotDraft((d) => ({ ...d, name: e.target.value }))}
                required
                value={editLotDraft.name}
              />
            </Field>
            <SelectField
              items={farmItems}
              label="Fazenda"
              onValueChange={(value) => handleFarmSelect("edit-lot", value)}
              value={editLotDraft.farm_id}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>GTA</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, gta: e.target.value }))}
                  value={editLotDraft.gta}
                />
              </Field>
              <Field>
                <FieldLabel>Nota Fiscal</FieldLabel>
                <Input
                  maxLength={80}
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, invoice_number: e.target.value }))}
                  value={editLotDraft.invoice_number}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={speciesItems}
                label="Especie"
                onValueChange={(value) =>
                  setEditLotDraft((d) => ({ ...d, breed_id: noBreedValue, species: value }))
                }
                value={editLotDraft.species}
              />
              <SelectField
                items={editLotBreedItems}
                label="Raca"
                onValueChange={(value) =>
                  handleBreedSelect("edit-lot", editLotDraft.species, value)
                }
                value={editLotDraft.breed_id}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={sexItems}
                label="Sexo do lote"
                onValueChange={(value) => setEditLotDraft((d) => ({ ...d, sex: value }))}
                value={editLotDraft.sex}
              />
              <SelectField
                items={ageRangeItems}
                label="Idade em meses"
                onValueChange={(value) => setEditLotDraft((d) => ({ ...d, age_range: value }))}
                value={editLotDraft.age_range}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={entryTypeItems}
                label="Tipo de entrada"
                onValueChange={(value) => setEditLotDraft((d) => ({ ...d, entry_type: value }))}
                value={editLotDraft.entry_type}
              />
              <Field>
                <FieldLabel>Data de entrada</FieldLabel>
                <Input
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, entry_date: e.target.value }))}
                  required
                  type="date"
                  value={editLotDraft.entry_date}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Peso medio de entrada em kg</FieldLabel>
                <Input
                  min="0.01"
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, entry_weight_kg: e.target.value }))}
                  required
                  step="0.01"
                  type="number"
                  value={editLotDraft.entry_weight_kg}
                />
              </Field>
              <Field>
                <FieldLabel>Preco por kg vivo</FieldLabel>
                <CurrencyInput
                  onChange={(value) => setEditLotDraft((d) => ({ ...d, price_per_kg: value }))}
                  placeholder="R$ 0,00"
                  required
                  value={editLotDraft.price_per_kg}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={healthStatusItems}
                label="Status de saude"
                onValueChange={(value) => setEditLotDraft((d) => ({ ...d, health_status: value }))}
                value={editLotDraft.health_status}
              />
              <Field>
                <FieldLabel>Quantidade de animais</FieldLabel>
                <Input
                  min="0"
                  onChange={(e) => setEditLotDraft((d) => ({ ...d, quantity: e.target.value }))}
                  required
                  step="1"
                  type="number"
                  value={editLotDraft.quantity}
                />
              </Field>
            </div>
          </FieldGroup>
          <DialogFooter>
            <DialogClose disabled={isSavingLot}>Cancelar</DialogClose>
            <Button disabled={!canWrite || isSavingLot} onClick={handleSaveLot}>
              {isSavingLot ? (
                <LoaderCircleIcon data-icon="inline-start" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
