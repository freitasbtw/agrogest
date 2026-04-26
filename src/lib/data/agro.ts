import { createSupabaseServerClient } from "@/lib/supabase/server"
import type {
  Animal,
  AnimalBreed,
  AnimalLoss,
  AnimalLot,
  AnimalLotLoss,
  Expense,
  ExpenseAllocation,
  Farm,
} from "@/lib/supabase/database.types"
import {
  animalBreedsMigrationMessage,
  animalLotsMigrationMessage,
  isMissingSupabaseColumn,
  isMissingSupabaseTable,
} from "@/lib/supabase/errors"

export type AgroDataResult<T> =
  | { data: T; isConfigured: true; error: null }
  | { data: T; isConfigured: true; error: string }
  | { data: T; isConfigured: false; error: string }

export type DashboardMetrics = {
  animalCount: number
  farmCount: number
  lotCount: number
  recentEntryCount: number
  totalAreaHectares: number
  treatmentCount: number
}

export type DashboardData = {
  animals: Animal[]
  breeds: AnimalBreed[]
  farms: Farm[]
  healthChart: Array<{ status: string; total: number }>
  lots: AnimalLot[]
  metrics: DashboardMetrics
  speciesChart: Array<{ species: string; total: number }>
}

export type ExpenseData = {
  allocations: ExpenseAllocation[]
  expenses: Expense[]
}

export type LossesData = {
  animalLosses: AnimalLoss[]
  lotLosses: AnimalLotLoss[]
}

type SupabaseLoadError = Parameters<typeof isMissingSupabaseTable>[0]

const emptyDashboardData: DashboardData = {
  animals: [],
  breeds: [],
  farms: [],
  healthChart: [],
  lots: [],
  metrics: {
    animalCount: 0,
    farmCount: 0,
    lotCount: 0,
    recentEntryCount: 0,
    totalAreaHectares: 0,
    treatmentCount: 0,
  },
  speciesChart: [],
}

function buildDashboardData(
  farms: Farm[],
  animals: Animal[],
  breeds: AnimalBreed[],
  lots: AnimalLot[]
): DashboardData {
  const healthTotals = new Map<string, number>()
  const speciesTotals = new Map<string, number>()
  const today = new Date()
  const thirtyDaysAgo = new Date(today)
  thirtyDaysAgo.setDate(today.getDate() - 30)
  const standaloneAnimals = animals.filter((animal) => animal.lot_id === null)

  standaloneAnimals.forEach((animal) => {
    healthTotals.set(
      animal.health_status,
      (healthTotals.get(animal.health_status) ?? 0) + 1
    )
    speciesTotals.set(
      animal.species,
      (speciesTotals.get(animal.species) ?? 0) + 1
    )
  })

  lots.forEach((lot) => {
    healthTotals.set(
      lot.health_status,
      (healthTotals.get(lot.health_status) ?? 0) + lot.quantity
    )
    speciesTotals.set(
      lot.species,
      (speciesTotals.get(lot.species) ?? 0) + lot.quantity
    )
  })

  const totalAreaHectares = farms.reduce(
    (total, farm) => total + farm.area_hectares,
    0
  )
  const lotAnimalCount = lots.reduce((total, lot) => total + lot.quantity, 0)
  const animalCount = standaloneAnimals.length + lotAnimalCount
  const recentAnimalCount = standaloneAnimals.filter(
    (animal) => new Date(animal.created_at) >= thirtyDaysAgo
  ).length
  const recentLotAnimalCount = lots
    .filter((lot) => new Date(`${lot.entry_date}T00:00:00`) >= thirtyDaysAgo)
    .reduce((total, lot) => total + lot.quantity, 0)

  return {
    animals,
    breeds,
    farms,
    healthChart: Array.from(healthTotals, ([status, total]) => ({
      status,
      total,
    })),
    lots,
    metrics: {
      animalCount,
      farmCount: farms.length,
      lotCount: lots.length,
      recentEntryCount: recentAnimalCount + recentLotAnimalCount,
      totalAreaHectares,
      treatmentCount:
        standaloneAnimals.filter(
          (animal) =>
            animal.health_status === "tratamento" ||
            animal.health_status === "quarentena"
        ).length +
        lots
          .filter(
            (lot) =>
              lot.health_status === "tratamento" ||
              lot.health_status === "quarentena"
          )
          .reduce((total, lot) => total + lot.quantity, 0),
    },
    speciesChart: Array.from(speciesTotals, ([species, total]) => ({
      species,
      total,
    })),
  }
}

function animalLotsLoadError(error: SupabaseLoadError): string {
  if (isMissingSupabaseTable(error, "animal_lots")) {
    return animalLotsMigrationMessage()
  }

  if (
    isMissingSupabaseColumn(error, "breed_id") ||
    isMissingSupabaseColumn(error, "entry_weight_kg")
  ) {
    return animalBreedsMigrationMessage()
  }

  return "Nao foi possivel carregar os lotes de animais."
}

function animalsLoadError(error: SupabaseLoadError): string {
  if (
    isMissingSupabaseColumn(error, "entry_date") ||
    isMissingSupabaseColumn(error, "age_range") ||
    isMissingSupabaseColumn(error, "breed_id")
  ) {
    return animalBreedsMigrationMessage()
  }

  if (isMissingSupabaseColumn(error, "is_active")) {
    return "A coluna de status ativo dos animais ainda nao existe no Supabase remoto. Aplique a migration de baixas individuais."
  }

  return "Nao foi possivel carregar os animais."
}

function animalBreedsLoadError(error: SupabaseLoadError): string {
  return isMissingSupabaseTable(error, "animal_breeds")
    ? animalBreedsMigrationMessage()
    : "Nao foi possivel carregar as racas."
}

function expensesLoadError(error: SupabaseLoadError): string {
  if (
    isMissingSupabaseTable(error, "expenses") ||
    isMissingSupabaseTable(error, "expense_allocations")
  ) {
    return "As tabelas de despesas ainda nao existem no Supabase remoto. Aplique a migration de custos, rateios e baixas."
  }

  return "Nao foi possivel carregar as despesas."
}

export async function getFarms(): Promise<AgroDataResult<Farm[]>> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return {
      data: [],
      error: "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      isConfigured: false,
    }
  }

  const { data, error } = await supabase
    .from("farms")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) {
    return {
      data: [],
      error: "Nao foi possivel carregar as fazendas.",
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
}

export async function getAnimalLots(): Promise<AgroDataResult<AnimalLot[]>> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return {
      data: [],
      error: "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      isConfigured: false,
    }
  }

  const { data, error } = await supabase
    .from("animal_lots")
    .select("*")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return {
      data: [],
      error: animalLotsLoadError(error),
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
}

export async function getAnimalBreeds(): Promise<AgroDataResult<AnimalBreed[]>> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return {
      data: [],
      error: "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      isConfigured: false,
    }
  }

  const { data, error } = await supabase
    .from("animal_breeds")
    .select("*")
    .order("species", { ascending: true })
    .order("name", { ascending: true })

  if (error) {
    return {
      data: [],
      error: animalBreedsLoadError(error),
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
}

export async function getAnimals(): Promise<AgroDataResult<Animal[]>> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return {
      data: [],
      error: "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      isConfigured: false,
    }
  }

  const { data, error } = await supabase
    .from("animals")
    .select("*")
    .eq("is_active", true)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return {
      data: [],
      error: animalsLoadError(error),
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
}

export async function getAnimalLotLosses(): Promise<AgroDataResult<AnimalLotLoss[]>> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return {
      data: [],
      error: "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      isConfigured: false,
    }
  }

  const { data, error } = await supabase
    .from("animal_lot_losses")
    .select("*")
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return {
      data: [],
      error: isMissingSupabaseTable(error, "animal_lot_losses")
        ? "A tabela de baixas ainda nao existe no Supabase remoto. Aplique a migration de custos, rateios e baixas."
        : "Nao foi possivel carregar as baixas.",
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
}

export async function getAnimalLosses(): Promise<AgroDataResult<AnimalLoss[]>> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return {
      data: [],
      error: "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      isConfigured: false,
    }
  }

  const { data, error } = await supabase
    .from("animal_losses")
    .select("*")
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return {
      data: [],
      error: isMissingSupabaseTable(error, "animal_losses")
        ? "A tabela de baixas individuais ainda nao existe no Supabase remoto. Aplique a migration de baixas individuais."
        : "Nao foi possivel carregar as baixas individuais.",
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
}

export async function getLossesData(): Promise<AgroDataResult<LossesData>> {
  const [animalLossesResult, lotLossesResult] = await Promise.all([
    getAnimalLosses(),
    getAnimalLotLosses(),
  ])
  const errors = [animalLossesResult.error, lotLossesResult.error].filter(Boolean)
  const data = {
    animalLosses: animalLossesResult.data,
    lotLosses: lotLossesResult.data,
  }

  if (!animalLossesResult.isConfigured || !lotLossesResult.isConfigured) {
    return {
      data,
      error: errors.join(" "),
      isConfigured: false,
    }
  }

  return {
    data,
    error: errors.length ? errors.join(" ") : null,
    isConfigured: true,
  }
}

export async function getExpenseData(): Promise<AgroDataResult<ExpenseData>> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return {
      data: { allocations: [], expenses: [] },
      error: "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      isConfigured: false,
    }
  }

  const expensesPromise = supabase
    .from("expenses")
    .select("*")
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
  const allocationsPromise = supabase
    .from("expense_allocations")
    .select("*")
    .order("created_at", { ascending: false })

  const [expensesResult, allocationsResult] = await Promise.all([
    expensesPromise,
    allocationsPromise,
  ])

  const errors: string[] = []

  if (expensesResult.error) {
    errors.push(expensesLoadError(expensesResult.error))
  }

  if (allocationsResult.error) {
    errors.push(expensesLoadError(allocationsResult.error))
  }

  return {
    data: {
      allocations: allocationsResult.data ?? [],
      expenses: expensesResult.data ?? [],
    },
    error: errors.length ? errors.join(" ") : null,
    isConfigured: true,
  }
}

export async function getDashboardData(): Promise<AgroDataResult<DashboardData>> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return {
      data: emptyDashboardData,
      error: "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      isConfigured: false,
    }
  }

  const farmsPromise = supabase
    .from("farms")
    .select("*")
    .order("created_at", { ascending: false })

  const lotsPromise = supabase
    .from("animal_lots")
    .select("*")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
  const animalsPromise = supabase
    .from("animals")
    .select("*")
    .eq("is_active", true)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
  const breedsPromise = supabase
    .from("animal_breeds")
    .select("*")
    .order("species", { ascending: true })
    .order("name", { ascending: true })

  const [farmsResult, animalsResult, breedsResult, lotsResult] =
    await Promise.all([farmsPromise, animalsPromise, breedsPromise, lotsPromise])

  const errors: string[] = []

  if (farmsResult.error) {
    errors.push("Nao foi possivel carregar as fazendas.")
  }

  if (animalsResult.error) {
    errors.push(animalsLoadError(animalsResult.error))
  }

  if (lotsResult.error) {
    errors.push(animalLotsLoadError(lotsResult.error))
  }

  if (breedsResult.error) {
    errors.push(animalBreedsLoadError(breedsResult.error))
  }

  const data = buildDashboardData(
    farmsResult.data ?? [],
    animalsResult.data ?? [],
    breedsResult.data ?? [],
    lotsResult.data ?? []
  )

  if (errors.length > 0) {
    return {
      data,
      error: errors.join(" "),
      isConfigured: true,
    }
  }

  return {
    data,
    error: null,
    isConfigured: true,
  }
}
