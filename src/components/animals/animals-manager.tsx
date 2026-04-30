"use client"

import { useMemo, useState } from "react"
import {
  ActivityIcon,
  BeefIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ConfirmAction } from "@/components/confirm-action"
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
} from "@/lib/schemas/agro"
import type {
  Animal,
  AnimalBreed,
  AnimalHealthStatus,
  AnimalLot,
  AnimalLotAgeRange,
  AnimalLotEntryType,
  AnimalLotSex,
  AnimalSpecies,
  Farm,
} from "@/lib/supabase/database.types"

type AnimalsManagerProps = {
  breeds: AnimalBreed[]
  farms: Farm[]
  initialAnimals: Animal[]
  initialLots: AnimalLot[]
}

type EntryMode = "single" | "lot"

type SelectItemOption<T extends string> = {
  label: string
  value: T
}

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

const noFarmValue = "sem-vinculo"
const noBreedValue = "selecione-raca"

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

const tablePageSize = 8

type PageToken = number | "ellipsis"

function SelectField<T extends string>({
  items,
  label,
  onValueChange,
  value,
}: {
  items: Array<SelectItemOption<T>>
  label: string
  onValueChange: (value: T) => void
  value: T
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select<T>
        items={items}
        onValueChange={(nextValue) => {
          if (nextValue !== null) {
            onValueChange(nextValue)
          }
        }}
        value={value}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

function InlineSelect<T extends string>({
  items,
  onValueChange,
  value,
}: {
  items: Array<SelectItemOption<T>>
  onValueChange: (value: T) => void
  value: T
}) {
  return (
    <Select<T>
      items={items}
      onValueChange={(nextValue) => {
        if (nextValue !== null) {
          onValueChange(nextValue)
        }
      }}
      value={value}
    >
      <SelectTrigger className="h-8 w-full min-w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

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
    return "Nao informado"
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
  return value ? `${animalLotAgeRangeLabels[value]} meses` : "Idade nao informada"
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
  farms,
  initialAnimals,
  initialLots,
}: AnimalsManagerProps) {
  const [mode, setMode] = useState<EntryMode>("single")
  const [animals, setAnimals] = useState(initialAnimals)
  const [lots, setLots] = useState(initialLots)
  const [animalDraft, setAnimalDraft] = useState<AnimalDraft>(emptyAnimalDraft)
  const [lotDraft, setLotDraft] = useState<AnimalLotDraft>(emptyLotDraft)
  const [editingAnimalRowId, setEditingAnimalRowId] = useState<string | null>(null)
  const [editingLotRowId, setEditingLotRowId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [animalPage, setAnimalPage] = useState(1)
  const [lotPage, setLotPage] = useState(1)
  const [animalSearch, setAnimalSearch] = useState("")
  const [lotSearch, setLotSearch] = useState("")
  const [inlineAnimalDraft, setInlineAnimalDraft] = useState<AnimalDraft | null>(null)
  const [inlineLotDraft, setInlineLotDraft] = useState<AnimalLotDraft | null>(null)
  const [isAnimalPending, setIsAnimalPending] = useState(false)
  const [isInlineAnimalPending, setIsInlineAnimalPending] = useState(false)
  const [isInlineLotPending, setIsInlineLotPending] = useState(false)
  const [isLotPending, setIsLotPending] = useState(false)

  const farmNameById = useMemo(() => {
    return new Map(farms.map((farm) => [farm.id, farm.name]))
  }, [farms])

  const breedNameById = useMemo(() => {
    return new Map(breeds.map((breed) => [breed.id, breed.name]))
  }, [breeds])

  const breedItemsBySpecies = useMemo(() => {
    const itemsBySpecies = new Map<AnimalSpecies, SelectItemOption<string>[]>()

    animalSpecies.forEach((species) => {
      itemsBySpecies.set(species, [
        { label: "Selecione uma raca", value: noBreedValue },
      ])
    })

    breeds.forEach((breed) => {
      itemsBySpecies.get(breed.species)?.push({
        label: breed.name,
        value: breed.id,
      })
    })

    return itemsBySpecies
  }, [breeds])

  const farmItems = useMemo(
    () => [
      { label: "Sem vinculo", value: noFarmValue },
      ...farms.map((farm) => ({ label: farm.name, value: farm.id })),
    ],
    [farms]
  )

  const animalBreedItems =
    breedItemsBySpecies.get(animalDraft.species) ?? [
      { label: "Selecione uma raca", value: noBreedValue },
    ]
  const lotBreedItems =
    breedItemsBySpecies.get(lotDraft.species) ?? [
      { label: "Selecione uma raca", value: noBreedValue },
    ]
  const inlineAnimalBreedItems =
    inlineAnimalDraft === null
      ? [{ label: "Selecione uma raca", value: noBreedValue }]
      : breedItemsBySpecies.get(inlineAnimalDraft.species) ?? [
          { label: "Selecione uma raca", value: noBreedValue },
        ]
  const inlineLotBreedItems =
    inlineLotDraft === null
      ? [{ label: "Selecione uma raca", value: noBreedValue }]
      : breedItemsBySpecies.get(inlineLotDraft.species) ?? [
          { label: "Selecione uma raca", value: noBreedValue },
        ]

  const totalLotAnimals = useMemo(
    () => lots.reduce((total, lot) => total + lot.quantity, 0),
    [lots]
  )
  const standaloneAnimalCount = useMemo(
    () => animals.filter((animal) => animal.lot_id === null).length,
    [animals]
  )
  const totalAnimals = standaloneAnimalCount + totalLotAnimals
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

  function resetAnimalForm() {
    setAnimalDraft(emptyAnimalDraft)
    setError(null)
  }

  function resetLotForm() {
    setLotDraft(emptyLotDraft)
    setError(null)
  }

  function startEditAnimal(animal: Animal) {
    setEditingAnimalRowId(animal.id)
    setInlineAnimalDraft(animalToDraft(animal))
    setError(null)
  }

  function startEditLot(lot: AnimalLot) {
    setEditingLotRowId(lot.id)
    setInlineLotDraft(lotToDraft(lot))
    setError(null)
  }

  function cancelInlineAnimalEdit() {
    setEditingAnimalRowId(null)
    setInlineAnimalDraft(null)
  }

  function cancelInlineLotEdit() {
    setEditingLotRowId(null)
    setInlineLotDraft(null)
  }

  function handleModeChange(value: unknown) {
    if (value === "single" || value === "lot") {
      setMode(value)
      setError(null)
    }
  }

  function breedName(breedId: string | null | undefined): string {
    if (!breedId) {
      return "Raca nao informada"
    }

    return breedNameById.get(breedId) ?? "Raca removida"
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
        setError(apiErrorMessage(body, "Nao foi possivel salvar o animal."))
        return
      }

      const parsed = animalResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou um animal em formato inesperado.")
        return
      }

      setAnimals((current) =>
        [parsed.data.animal, ...current]
      )
      resetAnimalForm()
      setAnimalPage(1)
      toast.success("Animal cadastrado com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de animais.")
      toast.error("Nao foi possivel conectar a API de animais.")
    } finally {
      setIsAnimalPending(false)
    }
  }

  async function handleLotSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (lotDraft.breed_id === noBreedValue) {
      setError("Selecione uma raca cadastrada para o lote.")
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
        setError(apiErrorMessage(body, "Nao foi possivel salvar o lote."))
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
    } catch {
      setError("Nao foi possivel conectar a API de lotes.")
      toast.error("Nao foi possivel conectar a API de lotes.")
    } finally {
      setIsLotPending(false)
    }
  }

  async function saveInlineAnimal(animalId: string) {
    if (!inlineAnimalDraft) {
      return
    }

    if (inlineAnimalDraft.breed_id === noBreedValue) {
      toast.error("Selecione uma raca cadastrada para o animal.")
      return
    }

    setIsInlineAnimalPending(true)
    setError(null)

    try {
      const response = await fetch(`/api/animals/${animalId}`, {
        body: JSON.stringify(animalPayloadFromDraft(inlineAnimalDraft)),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel atualizar o animal.")
        setError(message)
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
      cancelInlineAnimalEdit()
      toast.success("Animal atualizado com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de animais.")
      toast.error("Nao foi possivel conectar a API de animais.")
    } finally {
      setIsInlineAnimalPending(false)
    }
  }

  async function saveInlineLot(lotId: string) {
    if (!inlineLotDraft) {
      return
    }

    if (inlineLotDraft.breed_id === noBreedValue) {
      toast.error("Selecione uma raca cadastrada para o lote.")
      return
    }

    setIsInlineLotPending(true)
    setError(null)

    try {
      const response = await fetch(`/api/animal-lots/${lotId}`, {
        body: JSON.stringify(lotPayloadFromDraft(inlineLotDraft)),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel atualizar o lote.")
        setError(message)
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
      cancelInlineLotEdit()
      toast.success("Lote atualizado com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de lotes.")
      toast.error("Nao foi possivel conectar a API de lotes.")
    } finally {
      setIsInlineLotPending(false)
    }
  }

  async function deleteAnimal(animal: Animal) {
    setError(null)

    try {
      const response = await fetch(`/api/animals/${animal.id}`, {
        method: "DELETE",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel remover o animal.")
        setError(message)
        toast.error(message)
        return
      }

      setAnimals((current) => current.filter((item) => item.id !== animal.id))
      if (editingAnimalRowId === animal.id) {
        cancelInlineAnimalEdit()
      }
      toast.success("Animal removido com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de animais.")
      toast.error("Nao foi possivel conectar a API de animais.")
    }
  }

  async function deleteLot(lot: AnimalLot) {
    setError(null)

    try {
      const response = await fetch(`/api/animal-lots/${lot.id}`, {
        method: "DELETE",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel remover o lote.")
        setError(message)
        toast.error(message)
        return
      }

      setLots((current) => current.filter((item) => item.id !== lot.id))
      if (editingLotRowId === lot.id) {
        cancelInlineLotEdit()
      }
      toast.success("Lote removido com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de lotes.")
      toast.error("Nao foi possivel conectar a API de lotes.")
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Animais individuais</CardTitle>
            <CardDescription>Registros animal por animal</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(animals.length)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Lotes</CardTitle>
            <CardDescription>Saldo atual por lote</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(lots.length)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total no rebanho</CardTitle>
            <CardDescription>Avulsos + saldo dos lotes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(totalAnimals)}
            </div>
          </CardContent>
        </Card>
      </section>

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
            <Card>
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
                      onValueChange={(value) =>
                        setAnimalDraft((current) => ({
                          ...current,
                          farm_id: value,
                        }))
                      }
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
                          setAnimalDraft((current) => ({
                            ...current,
                            breed_id: value,
                          }))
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
                        <Input
                          id="animal-price-per-kg"
                          min="0"
                          onChange={(event) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              price_per_kg: event.target.value,
                            }))
                          }
                          required
                          step="0.01"
                          type="number"
                          value={animalDraft.price_per_kg}
                        />
                      </Field>
                    </div>
                  </FieldGroup>
                  <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-muted-foreground">
                      Custo inicial: {formatCurrency(animalInitialCost)}
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button disabled={isAnimalPending} type="submit">
                        {isAnimalPending ? (
                          <LoaderCircleIcon data-icon="inline-start" />
                        ) : (
                          <PlusIcon data-icon="inline-start" />
                        )}
                        Cadastrar
                      </Button>
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="min-w-0">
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
                <Table className="min-w-[1180px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Animal</TableHead>
                      <TableHead>Fazenda</TableHead>
                      <TableHead>Entrada</TableHead>
                      <TableHead>Perfil</TableHead>
                      <TableHead>Documentos</TableHead>
                      <TableHead className="text-right">Peso / Custo</TableHead>
                      <TableHead className="text-right">Acoes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {animals.length ? (
                      visibleAnimals.map((animal) => {
                        const isEditing = editingAnimalRowId === animal.id
                        const draft = isEditing ? inlineAnimalDraft : null

                        return (
                          <TableRow key={animal.id}>
                            <TableCell>
                              {isEditing && draft ? (
                                <div className="flex min-w-48 flex-col gap-2">
                                  <Input
                                    className="h-8"
                                    maxLength={80}
                                    onChange={(event) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? { ...current, dia: event.target.value }
                                          : current
                                      )
                                    }
                                    placeholder="DIA"
                                    value={draft.dia}
                                  />
                                  <Input
                                    className="h-8"
                                    maxLength={80}
                                    onChange={(event) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? { ...current, tag: event.target.value }
                                          : current
                                      )
                                    }
                                    placeholder="Identificacao"
                                    required
                                    value={draft.tag}
                                  />
                                  <InlineSelect
                                    items={healthStatusItems}
                                    onValueChange={(value) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? { ...current, health_status: value }
                                          : current
                                      )
                                    }
                                    value={draft.health_status}
                                  />
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1">
                                  <span className="font-medium">
                                    {displayDia(animal.dia)}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {animal.tag}
                                  </span>
                                  <Badge
                                    variant={statusVariant(animal.health_status)}
                                  >
                                    {
                                      animalHealthStatusLabels[
                                        animal.health_status
                                      ]
                                    }
                                  </Badge>
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              {isEditing && draft ? (
                                <InlineSelect
                                  items={farmItems}
                                  onValueChange={(value) =>
                                    setInlineAnimalDraft((current) =>
                                      current
                                        ? { ...current, farm_id: value }
                                        : current
                                    )
                                  }
                                  value={draft.farm_id}
                                />
                              ) : animal.farm_id ? (
                                farmNameById.get(animal.farm_id) ??
                                "Fazenda removida"
                              ) : (
                                "Sem vinculo"
                              )}
                            </TableCell>
                            <TableCell>
                              {isEditing && draft ? (
                                <div className="flex min-w-40 flex-col gap-2">
                                  <InlineSelect
                                    items={entryTypeItems}
                                    onValueChange={(value) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? { ...current, entry_type: value }
                                          : current
                                      )
                                    }
                                    value={draft.entry_type}
                                  />
                                  <Input
                                    className="h-8"
                                    onChange={(event) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? {
                                              ...current,
                                              entry_date: event.target.value,
                                            }
                                          : current
                                      )
                                    }
                                    type="date"
                                    value={draft.entry_date}
                                  />
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1">
                                  <Badge variant="secondary">
                                    {animalLotEntryTypeLabels[animal.entry_type]}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDate(animal.entry_date)}
                                  </span>
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              {isEditing && draft ? (
                                <div className="flex min-w-44 flex-col gap-2">
                                  <InlineSelect
                                    items={speciesItems}
                                    onValueChange={(value) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? {
                                              ...current,
                                              breed_id: noBreedValue,
                                              species: value,
                                            }
                                          : current
                                      )
                                    }
                                    value={draft.species}
                                  />
                                  <InlineSelect
                                    items={inlineAnimalBreedItems}
                                    onValueChange={(value) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? { ...current, breed_id: value }
                                          : current
                                      )
                                    }
                                    value={draft.breed_id}
                                  />
                                  <InlineSelect
                                    items={ageRangeItems}
                                    onValueChange={(value) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? { ...current, age_range: value }
                                          : current
                                      )
                                    }
                                    value={draft.age_range}
                                  />
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1">
                                  <span>{animalSpeciesLabels[animal.species]}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {breedName(animal.breed_id)}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {ageRangeLabel(animal.age_range)}
                                  </span>
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              {isEditing && draft ? (
                                <div className="flex min-w-36 flex-col gap-2">
                                  <Input
                                    className="h-8"
                                    maxLength={80}
                                    onChange={(event) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? { ...current, gta: event.target.value }
                                          : current
                                      )
                                    }
                                    placeholder="GTA"
                                    value={draft.gta}
                                  />
                                  <Input
                                    className="h-8"
                                    maxLength={80}
                                    onChange={(event) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? {
                                              ...current,
                                              invoice_number: event.target.value,
                                            }
                                          : current
                                      )
                                    }
                                    placeholder="Nota Fiscal"
                                    value={draft.invoice_number}
                                  />
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1">
                                  <span>{animal.gta ?? "GTA pendente"}</span>
                                  <span className="text-xs text-muted-foreground">
                                    NF {animal.invoice_number ?? "pendente"}
                                  </span>
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {isEditing && draft ? (
                                <div className="ml-auto flex min-w-36 flex-col gap-2">
                                  <Input
                                    className="h-8 text-right"
                                    min="0.01"
                                    onChange={(event) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? {
                                              ...current,
                                              weight_kg: event.target.value,
                                            }
                                          : current
                                      )
                                    }
                                    step="0.01"
                                    type="number"
                                    value={draft.weight_kg}
                                  />
                                  <Input
                                    className="h-8 text-right"
                                    min="0"
                                    onChange={(event) =>
                                      setInlineAnimalDraft((current) =>
                                        current
                                          ? {
                                              ...current,
                                              price_per_kg: event.target.value,
                                            }
                                          : current
                                      )
                                    }
                                    step="0.01"
                                    type="number"
                                    value={draft.price_per_kg}
                                  />
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1">
                                  <span>{formatWeight(animal.weight_kg)}</span>
                                  <span>{formatCurrency(animal.initial_cost)}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {formatCurrency(animal.price_per_kg)}/kg
                                  </span>
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col justify-end gap-2 sm:flex-row">
                                {isEditing ? (
                                  <>
                                    <Button
                                      disabled={isInlineAnimalPending}
                                      onClick={() => saveInlineAnimal(animal.id)}
                                      size="sm"
                                    >
                                      {isInlineAnimalPending ? (
                                        <LoaderCircleIcon data-icon="inline-start" />
                                      ) : (
                                        <PlusIcon data-icon="inline-start" />
                                      )}
                                      Salvar
                                    </Button>
                                    <Button
                                      disabled={isInlineAnimalPending}
                                      onClick={cancelInlineAnimalEdit}
                                      size="sm"
                                      variant="outline"
                                    >
                                      <XIcon data-icon="inline-start" />
                                      Cancelar
                                    </Button>
                                  </>
                                ) : (
                                  <>
                                    <Button
                                      onClick={() => startEditAnimal(animal)}
                                      size="sm"
                                      variant="outline"
                                    >
                                      <PencilIcon data-icon="inline-start" />
                                      Editar
                                    </Button>
                                    <ConfirmAction
                                      confirmLabel="Remover"
                                      description={`O animal ${displayDia(
                                        animal.dia
                                      )} sera removido do cadastro.`}
                                      onConfirm={() => deleteAnimal(animal)}
                                      title="Remover animal?"
                                    >
                                      <Button size="sm" variant="destructive">
                                        <Trash2Icon data-icon="inline-start" />
                                        Remover
                                      </Button>
                                    </ConfirmAction>
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell
                          className="h-28 text-center text-muted-foreground"
                          colSpan={7}
                        >
                          {animalSearch
                            ? `Nenhum animal encontrado para "${animalSearch}".`
                            : "Nenhum animal individual cadastrado."}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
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
            <div className="flex flex-col gap-5">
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
                          setLotDraft((current) => ({ ...current, farm_id: value }))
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
                            setLotDraft((current) => ({
                              ...current,
                              breed_id: value,
                            }))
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
                          <Input
                            id="lot-price-per-kg"
                            min="0"
                            onChange={(event) =>
                              setLotDraft((current) => ({
                                ...current,
                                price_per_kg: event.target.value,
                              }))
                            }
                            required
                            step="0.01"
                            type="number"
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
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Button disabled={isLotPending} type="submit">
                          {isLotPending ? (
                            <LoaderCircleIcon data-icon="inline-start" />
                          ) : (
                            <PlusIcon data-icon="inline-start" />
                          )}
                          Cadastrar
                        </Button>
                      </div>
                    </div>
                  </form>
                </CardContent>
              </Card>

            </div>

            <div className="flex flex-col gap-5">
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
                  <Table className="min-w-[1220px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lote</TableHead>
                        <TableHead>Entrada</TableHead>
                        <TableHead>Perfil</TableHead>
                        <TableHead>Documentos</TableHead>
                        <TableHead className="text-right">Peso medio</TableHead>
                        <TableHead className="text-right">Saldo</TableHead>
                        <TableHead className="text-right">Custo</TableHead>
                        <TableHead className="text-right">Acoes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lots.length ? (
                        visibleLots.map((lot) => {
                          const isEditing = editingLotRowId === lot.id
                          const draft = isEditing ? inlineLotDraft : null

                          return (
                            <TableRow key={lot.id}>
                              <TableCell>
                                {isEditing && draft ? (
                                  <div className="flex min-w-48 flex-col gap-2">
                                    <Input
                                      className="h-8"
                                      maxLength={80}
                                      onChange={(event) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? {
                                                ...current,
                                                name: event.target.value,
                                              }
                                            : current
                                        )
                                      }
                                      value={draft.name}
                                    />
                                    <InlineSelect
                                      items={farmItems}
                                      onValueChange={(value) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? { ...current, farm_id: value }
                                            : current
                                        )
                                      }
                                      value={draft.farm_id}
                                    />
                                  </div>
                                ) : (
                                  <div className="flex flex-col gap-1">
                                    <span className="font-medium">{lot.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {breedName(lot.breed_id)}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {lot.farm_id
                                        ? farmNameById.get(lot.farm_id) ??
                                          "Fazenda removida"
                                        : "Sem vinculo"}
                                    </span>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell>
                                {isEditing && draft ? (
                                  <div className="flex min-w-40 flex-col gap-2">
                                    <InlineSelect
                                      items={entryTypeItems}
                                      onValueChange={(value) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? { ...current, entry_type: value }
                                            : current
                                        )
                                      }
                                      value={draft.entry_type}
                                    />
                                    <Input
                                      className="h-8"
                                      onChange={(event) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? {
                                                ...current,
                                                entry_date: event.target.value,
                                              }
                                            : current
                                        )
                                      }
                                      type="date"
                                      value={draft.entry_date}
                                    />
                                  </div>
                                ) : (
                                  <div className="flex flex-col gap-1">
                                    <Badge variant="secondary">
                                      {animalLotEntryTypeLabels[lot.entry_type]}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">
                                      {formatDate(lot.entry_date)}
                                    </span>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell>
                                {isEditing && draft ? (
                                  <div className="flex min-w-44 flex-col gap-2">
                                    <InlineSelect
                                      items={speciesItems}
                                      onValueChange={(value) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? {
                                                ...current,
                                                breed_id: noBreedValue,
                                                species: value,
                                              }
                                            : current
                                        )
                                      }
                                      value={draft.species}
                                    />
                                    <InlineSelect
                                      items={inlineLotBreedItems}
                                      onValueChange={(value) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? { ...current, breed_id: value }
                                            : current
                                        )
                                      }
                                      value={draft.breed_id}
                                    />
                                    <InlineSelect
                                      items={sexItems}
                                      onValueChange={(value) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? { ...current, sex: value }
                                            : current
                                        )
                                      }
                                      value={draft.sex}
                                    />
                                    <InlineSelect
                                      items={ageRangeItems}
                                      onValueChange={(value) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? { ...current, age_range: value }
                                            : current
                                        )
                                      }
                                      value={draft.age_range}
                                    />
                                    <InlineSelect
                                      items={healthStatusItems}
                                      onValueChange={(value) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? {
                                                ...current,
                                                health_status: value,
                                              }
                                            : current
                                        )
                                      }
                                      value={draft.health_status}
                                    />
                                  </div>
                                ) : (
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
                                )}
                              </TableCell>
                              <TableCell>
                                {isEditing && draft ? (
                                  <div className="flex min-w-36 flex-col gap-2">
                                    <Input
                                      className="h-8"
                                      maxLength={80}
                                      onChange={(event) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? { ...current, gta: event.target.value }
                                            : current
                                        )
                                      }
                                      placeholder="GTA"
                                      value={draft.gta}
                                    />
                                    <Input
                                      className="h-8"
                                      maxLength={80}
                                      onChange={(event) =>
                                        setInlineLotDraft((current) =>
                                          current
                                            ? {
                                                ...current,
                                                invoice_number:
                                                  event.target.value,
                                              }
                                            : current
                                        )
                                      }
                                      placeholder="Nota Fiscal"
                                      value={draft.invoice_number}
                                    />
                                  </div>
                                ) : (
                                  <div className="flex flex-col gap-1">
                                    <span>{lot.gta ?? "GTA pendente"}</span>
                                    <span className="text-xs text-muted-foreground">
                                      NF {lot.invoice_number ?? "pendente"}
                                    </span>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                {isEditing && draft ? (
                                  <Input
                                    className="ml-auto h-8 w-28 text-right"
                                    min="0.01"
                                    onChange={(event) =>
                                      setInlineLotDraft((current) =>
                                        current
                                          ? {
                                              ...current,
                                              entry_weight_kg: event.target.value,
                                            }
                                          : current
                                      )
                                    }
                                    step="0.01"
                                    type="number"
                                    value={draft.entry_weight_kg}
                                  />
                                ) : (
                                  formatWeight(lot.entry_weight_kg)
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                {isEditing && draft ? (
                                  <Input
                                    className="ml-auto h-8 w-24 text-right"
                                    min="1"
                                    onChange={(event) =>
                                      setInlineLotDraft((current) =>
                                        current
                                          ? {
                                              ...current,
                                              quantity: event.target.value,
                                            }
                                          : current
                                      )
                                    }
                                    step="1"
                                    type="number"
                                    value={draft.quantity}
                                  />
                                ) : (
                                  <div className="flex flex-col gap-1">
                                    <span>{formatInteger(lot.quantity)}</span>
                                    <span className="text-xs text-muted-foreground">
                                      inicial {formatInteger(lot.initial_quantity)}
                                    </span>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                {isEditing && draft ? (
                                  <Input
                                    className="ml-auto h-8 w-28 text-right"
                                    min="0"
                                    onChange={(event) =>
                                      setInlineLotDraft((current) =>
                                        current
                                          ? {
                                              ...current,
                                              price_per_kg: event.target.value,
                                            }
                                          : current
                                      )
                                    }
                                    step="0.01"
                                    type="number"
                                    value={draft.price_per_kg}
                                  />
                                ) : (
                                  <div className="flex flex-col gap-1">
                                    <span>{formatCurrency(lot.initial_cost)}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {formatCurrency(lot.price_per_kg)}/kg
                                    </span>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col justify-end gap-2 sm:flex-row">
                                  {isEditing ? (
                                    <>
                                      <Button
                                        disabled={isInlineLotPending}
                                        onClick={() => saveInlineLot(lot.id)}
                                        size="sm"
                                      >
                                        {isInlineLotPending ? (
                                          <LoaderCircleIcon data-icon="inline-start" />
                                        ) : (
                                          <PlusIcon data-icon="inline-start" />
                                        )}
                                        Salvar
                                      </Button>
                                      <Button
                                        disabled={isInlineLotPending}
                                        onClick={cancelInlineLotEdit}
                                        size="sm"
                                        variant="outline"
                                      >
                                        <XIcon data-icon="inline-start" />
                                        Cancelar
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <Button
                                        onClick={() => startEditLot(lot)}
                                        size="sm"
                                        variant="outline"
                                      >
                                        <PencilIcon data-icon="inline-start" />
                                        Editar
                                      </Button>
                                      <ConfirmAction
                                        confirmLabel="Remover"
                                        description={`O lote ${lot.name} sera removido do cadastro.`}
                                        onConfirm={() => deleteLot(lot)}
                                        title="Remover lote?"
                                      >
                                        <Button size="sm" variant="destructive">
                                          <Trash2Icon data-icon="inline-start" />
                                          Remover
                                        </Button>
                                      </ConfirmAction>
                                    </>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        })
                      ) : (
                        <TableRow>
                          <TableCell
                            className="h-28 text-center text-muted-foreground"
                            colSpan={8}
                          >
                            {lotSearch
                              ? `Nenhum lote encontrado para "${lotSearch}".`
                              : "Nenhum lote cadastrado."}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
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
    </div>
  )
}
