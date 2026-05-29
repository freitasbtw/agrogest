import { animalLotAgeRangeLabels } from "@/lib/schemas/agro"
import type {
  Animal,
  AnimalHealthStatus,
  AnimalLot,
  AnimalLotAgeRange,
} from "@/lib/supabase/database.types"

import {
  emptyAnimalDraft,
  emptyLotDraft,
  noBreedValue,
  noFarmValue,
  tablePageSize,
} from "./constants"
import type { AnimalDraft, AnimalLotDraft, PageToken } from "./types"

export function animalDraftForFarm(farmId: string | null | undefined): AnimalDraft {
  return {
    ...emptyAnimalDraft,
    farm_id: farmId ?? noFarmValue,
  }
}

export function lotDraftForFarm(farmId: string | null | undefined): AnimalLotDraft {
  return {
    ...emptyLotDraft,
    farm_id: farmId ?? noFarmValue,
  }
}

export function animalToDraft(animal: Animal): AnimalDraft {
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

export function lotToDraft(lot: AnimalLot): AnimalLotDraft {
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

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "Sem data"
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`))
}

export function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatWeight(value: number | null | undefined): string {
  if (typeof value !== "number") {
    return "Não informado"
  }

  return `${formatNumber(value)} kg`
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    style: "currency",
  }).format(value)
}

export function positiveProduct(values: string[]): number {
  const numbers = values.map((value) => Number(value))

  if (numbers.some((value) => !Number.isFinite(value) || value <= 0)) {
    return 0
  }

  return numbers.reduce((total, value) => total * value, 1)
}

export function optionalText(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function displayDia(value: string | null): string {
  return value ?? "DIA pendente"
}

export function ageRangeLabel(value: AnimalLotAgeRange | null | undefined): string {
  return value ? `${animalLotAgeRangeLabels[value]} meses` : "Idade não informada"
}

export function statusVariant(
  status: AnimalHealthStatus
): "destructive" | "secondary" {
  return status === "tratamento" || status === "quarentena"
    ? "destructive"
    : "secondary"
}

export function getPageCount(totalItems: number): number {
  return Math.max(1, Math.ceil(totalItems / tablePageSize))
}

export function pageTokens(currentPage: number, totalPages: number): PageToken[] {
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

export function pagedItems<T>(items: T[], currentPage: number): T[] {
  const start = (currentPage - 1) * tablePageSize
  return items.slice(start, start + tablePageSize)
}

export function animalPayloadFromDraft(draft: AnimalDraft) {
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

export function lotPayloadFromDraft(draft: AnimalLotDraft) {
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
