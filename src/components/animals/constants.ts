import {
  animalHealthStatusLabels,
  animalHealthStatuses,
  animalLotAgeRangeLabels,
  animalLotAgeRanges,
  animalLotEntryTypeLabels,
  animalLotEntryTypes,
  animalLotSexLabels,
  animalLotSexes,
  animalSpecies,
  animalSpeciesLabels,
  cultureTypeLabels,
  cultureTypes,
} from "@/lib/schemas/agro"

import type { AnimalDraft, AnimalLotDraft, BreedDraft, FarmDraft } from "./types"

export const noFarmValue = "sem-vinculo"
export const noBreedValue = "selecione-raca"
export const createFarmValue = "criar-nova-fazenda"
export const createBreedValue = "criar-nova-raca"

export const tablePageSize = 8

export const emptyAnimalDraft: AnimalDraft = {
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

export const emptyLotDraft: AnimalLotDraft = {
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

export const emptyFarmDraft: FarmDraft = {
  area_hectares: "",
  culture_type: "recria_engorda",
  location: "",
  name: "",
}

export const emptyBreedDraft: BreedDraft = {
  name: "",
  species: "bovino",
}

export const speciesItems = animalSpecies.map((species) => ({
  label: animalSpeciesLabels[species],
  value: species,
}))

export const sexItems = animalLotSexes.map((sex) => ({
  label: animalLotSexLabels[sex],
  value: sex,
}))

export const entryTypeItems = animalLotEntryTypes.map((type) => ({
  label: animalLotEntryTypeLabels[type],
  value: type,
}))

export const ageRangeItems = animalLotAgeRanges.map((range) => ({
  label: `${animalLotAgeRangeLabels[range]} meses`,
  value: range,
}))

export const healthStatusItems = animalHealthStatuses.map((status) => ({
  label: animalHealthStatusLabels[status],
  value: status,
}))

export const cultureItems = cultureTypes.map((type) => ({
  label: cultureTypeLabels[type],
  value: type,
}))
