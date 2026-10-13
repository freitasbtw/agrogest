import type {
  AnimalHealthStatus,
  AnimalLotAgeRange,
  AnimalLotEntryType,
  AnimalLotSex,
  AnimalSpecies,
  CultureType,
} from "@/lib/supabase/database.types"

export type EntryMode = "single" | "lot"

export type FormTarget = "animal" | "lot" | "edit-animal" | "edit-lot"

export type PageToken = number | "ellipsis"

export type AnimalDraft = {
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

export type AnimalLotDraft = {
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

export type FarmDraft = {
  area_hectares: string
  culture_type: CultureType
  location: string
  name: string
}

export type BreedDraft = {
  name: string
  species: AnimalSpecies
}
