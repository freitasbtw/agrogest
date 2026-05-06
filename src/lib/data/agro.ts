import { cache } from "react"
import type { SupabaseClient } from "@supabase/supabase-js"

import { createSupabaseServerClient } from "@/lib/supabase/server"
import type {
  ActivityLog,
  Animal,
  AnimalBreed,
  AnimalLoss,
  AnimalLot,
  AnimalLotLoss,
  Database,
  Expense,
  ExpenseAllocation,
  Farm,
  LotSale,
  SalePriceReference,
} from "@/lib/supabase/database.types"
import {
  animalBreedsMigrationMessage,
  animalLotsMigrationMessage,
  isMissingSupabaseColumn,
  isMissingSupabaseTable,
  lotSalesMigrationMessage,
  salePriceReferencesMigrationMessage,
} from "@/lib/supabase/errors"

export type AgroDataResult<T> =
  | { data: T; isConfigured: true; error: null }
  | { data: T; isConfigured: true; error: string }
  | { data: T; isConfigured: false; error: string }

export type DashboardMetrics = {
  animalCount: number
  expenseTotal: number
  farmCount: number
  lotCount: number
  recentEntryCount: number
  salesCount: number
  totalAreaHectares: number
  treatmentCount: number
}

export type MonthlyFinancial = {
  cost: number
  month: string
  result: number
  revenue: number
}

export type DashboardData = {
  animals: Animal[]
  breeds: AnimalBreed[]
  farms: Farm[]
  healthChart: Array<{ status: string; total: number }>
  lots: AnimalLot[]
  metrics: DashboardMetrics
  monthlyFinancials: MonthlyFinancial[]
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
type AgroSupabaseClient = SupabaseClient<Database>
type AuthenticatedDataContext =
  | { status: "ready"; supabase: AgroSupabaseClient; userId: string }
  | { status: "unconfigured" }
  | { status: "unauthenticated" }

const missingSupabaseConfigMessage =
  "Configure as variaveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
const invalidSessionMessage = "Sessao invalida. Entre novamente para carregar os dados."

const getAuthenticatedDataContext = cache(
  async (): Promise<AuthenticatedDataContext> => {
    const supabase = await createSupabaseServerClient()

    if (supabase === null) {
      return { status: "unconfigured" }
    }

    const { data, error } = await supabase.auth.getClaims()
    const userId = data?.claims.sub

    if (error || !userId) {
      return { status: "unauthenticated" }
    }

    return { status: "ready", supabase, userId }
  }
)

function emptyForMissingConfig<T>(data: T): AgroDataResult<T> {
  return {
    data,
    error: missingSupabaseConfigMessage,
    isConfigured: false,
  }
}

function emptyForInvalidSession<T>(data: T): AgroDataResult<T> {
  return {
    data,
    error: invalidSessionMessage,
    isConfigured: true,
  }
}

const emptyDashboardData: DashboardData = {
  animals: [],
  breeds: [],
  farms: [],
  healthChart: [],
  lots: [],
  metrics: {
    animalCount: 0,
    expenseTotal: 0,
    farmCount: 0,
    lotCount: 0,
    recentEntryCount: 0,
    salesCount: 0,
    totalAreaHectares: 0,
    treatmentCount: 0,
  },
  monthlyFinancials: [],
  speciesChart: [],
}

function buildMonthlyFinancials(
  sales: Array<{
    lot_id: string
    sale_date: string
    price_per_arroba: number
    average_weight_kg: number
    disclassification_discount: number
    quantity_sold: number
  }>,
  expenses: Array<{ amount: number; expense_date: string }>
): MonthlyFinancial[] {
  const monthMap = new Map<string, { revenue: number; cost: number }>()

  for (const sale of sales) {
    const month = sale.sale_date.substring(0, 7)
    const grossRevenue =
      (sale.quantity_sold * sale.average_weight_kg / 15) *
      sale.price_per_arroba
    const current = monthMap.get(month) ?? { revenue: 0, cost: 0 }
    monthMap.set(month, { ...current, revenue: current.revenue + grossRevenue })
  }

  for (const expense of expenses) {
    const month = expense.expense_date.substring(0, 7)
    const current = monthMap.get(month) ?? { revenue: 0, cost: 0 }
    monthMap.set(month, { ...current, cost: current.cost + expense.amount })
  }

  return Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, { revenue, cost }]) => ({
      cost,
      month,
      result: revenue - cost,
      revenue,
    }))
}

function buildDashboardData(
  farms: Farm[],
  animals: Animal[],
  breeds: AnimalBreed[],
  lots: AnimalLot[],
  expenses: Array<{ amount: number }>,
  salesCount: number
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
  const expenseTotal = expenses.reduce((total, expense) => total + expense.amount, 0)
  const treatmentCount =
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
      expenseTotal,
      farmCount: farms.length,
      lotCount: lots.length,
      recentEntryCount: recentAnimalCount + recentLotAnimalCount,
      salesCount,
      totalAreaHectares,
      treatmentCount,
    },
    monthlyFinancials: [],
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
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("farms")
    .select("*")
    .eq("user_id", context.userId)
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
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("animal_lots")
    .select("*")
    .eq("user_id", context.userId)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return {
      data: [],
      error: animalLotsLoadError(error),
      isConfigured: true,
    }
  }

  return {
    data,
    error: null,
    isConfigured: true,
  }
}

export async function getAnimalBreeds(): Promise<AgroDataResult<AnimalBreed[]>> {
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("animal_breeds")
    .select("*")
    .eq("user_id", context.userId)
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
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("animals")
    .select("*")
    .eq("user_id", context.userId)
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

export async function getAllAnimals(): Promise<AgroDataResult<Animal[]>> {
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("animals")
    .select("*")
    .eq("user_id", context.userId)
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

export async function getSoldAnimals(): Promise<AgroDataResult<Animal[]>> {
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("animals")
    .select("*")
    .eq("user_id", context.userId)
    .eq("is_active", false)
    .not("exit_reason", "is", null)
    .order("exit_date", { ascending: false })
    .order("updated_at", { ascending: false })

  if (error) {
    return {
      data: [],
      error: animalsLoadError(error),
      isConfigured: true,
    }
  }

  return {
    data: (data ?? []).filter((animal) =>
      animal.exit_reason?.startsWith("Venda do lote")
    ),
    error: null,
    isConfigured: true,
  }
}

export async function getAnimalLotLosses(): Promise<AgroDataResult<AnimalLotLoss[]>> {
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("animal_lot_losses")
    .select("*")
    .eq("user_id", context.userId)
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
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("animal_losses")
    .select("*")
    .eq("user_id", context.userId)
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
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig({ allocations: [], expenses: [] })
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession({ allocations: [], expenses: [] })
  }

  const expensesPromise = context.supabase
    .from("expenses")
    .select("*")
    .eq("user_id", context.userId)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
  const allocationsPromise = context.supabase
    .from("expense_allocations")
    .select("*")
    .eq("user_id", context.userId)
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

export async function getLotSales(): Promise<AgroDataResult<LotSale[]>> {
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("lot_sales")
    .select("*")
    .eq("user_id", context.userId)
    .order("sale_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return {
      data: [],
      error: isMissingSupabaseTable(error, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel carregar as vendas dos lotes.",
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
}

export async function getSalePriceReferences(): Promise<
  AgroDataResult<SalePriceReference[]>
> {
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig([])
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession([])
  }

  const { data, error } = await context.supabase
    .from("sale_price_references")
    .select("*")
    .order("sale_month", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(30)

  if (error) {
    return {
      data: [],
      error: isMissingSupabaseTable(error, "sale_price_references")
        ? salePriceReferencesMigrationMessage()
        : "Nao foi possivel carregar as referencias anonimas de preco.",
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
}

export async function getDashboardData(): Promise<AgroDataResult<DashboardData>> {
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") {
    return emptyForMissingConfig(emptyDashboardData)
  }

  if (context.status === "unauthenticated") {
    return emptyForInvalidSession(emptyDashboardData)
  }

  const farmsPromise = context.supabase
    .from("farms")
    .select("*")
    .eq("user_id", context.userId)
    .order("created_at", { ascending: false })

  const lotsPromise = context.supabase
    .from("animal_lots")
    .select("*")
    .eq("user_id", context.userId)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
  const animalsPromise = context.supabase
    .from("animals")
    .select("*")
    .eq("user_id", context.userId)
    .eq("is_active", true)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
  const breedsPromise = context.supabase
    .from("animal_breeds")
    .select("*")
    .eq("user_id", context.userId)
    .order("species", { ascending: true })
    .order("name", { ascending: true })
  const expensesPromise = context.supabase
    .from("expenses")
    .select("id, amount, expense_date")
    .eq("user_id", context.userId)
  const salesPromise = context.supabase
    .from("lot_sales")
    .select("id, lot_id, sale_date, price_per_arroba, average_weight_kg, disclassification_discount, quantity_sold")
    .eq("user_id", context.userId)

  const [
    farmsResult,
    animalsResult,
    breedsResult,
    lotsResult,
    expensesResult,
    salesResult,
  ] = await Promise.all([
    farmsPromise,
    animalsPromise,
    breedsPromise,
    lotsPromise,
    expensesPromise,
    salesPromise,
  ])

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

  if (salesResult.error) {
    errors.push(
      isMissingSupabaseTable(salesResult.error, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel carregar as vendas dos lotes."
    )
  }

  const lots = lotsResult.data ?? []

  const baseData = buildDashboardData(
    farmsResult.data ?? [],
    animalsResult.data ?? [],
    breedsResult.data ?? [],
    lots,
    (expensesResult.data ?? []) as Array<{ amount: number }>,
    salesResult.data?.length ?? 0
  )

  const data: DashboardData = {
    ...baseData,
    monthlyFinancials: buildMonthlyFinancials(
      (salesResult.data ?? []) as Array<{
        lot_id: string
        sale_date: string
        price_per_arroba: number
        average_weight_kg: number
        disclassification_discount: number
        quantity_sold: number
      }>,
      (expensesResult.data ?? []) as Array<{ amount: number; expense_date: string }>
    ),
  }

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

export const getActivityLogs = cache(async (): Promise<AgroDataResult<ActivityLog[]>> => {
  const context = await getAuthenticatedDataContext()

  if (context.status === "unconfigured") return emptyForMissingConfig([])
  if (context.status === "unauthenticated") return emptyForInvalidSession([])

  const { data, error } = await context.supabase
    .from("activity_logs")
    .select("*")
    .eq("user_id", context.userId)
    .order("created_at", { ascending: false })
    .limit(500)

  if (error) {
    return {
      data: [],
      error: "Nao foi possivel carregar os logs de atividade.",
      isConfigured: true,
    }
  }

  return { data, error: null, isConfigured: true }
})
