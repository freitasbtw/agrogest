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
import { calculateLotSaleFinancials } from "@/lib/domain/finance"
import {
  auditResourceTypeFilterValues,
  type AuditResourceType,
} from "@/lib/audit/resource-types"
import type { PaginationMeta } from "@/lib/api/pagination"
import { paginationMeta } from "@/lib/api/pagination"
import {
  filterAnimalsByFarm,
  filterExpenseDataByFarm,
  filterFarmsByView,
  filterLossesDataByFarm,
  filterLotsByFarm,
  filterSalesByFarm,
  resolveFarmViewId,
} from "@/lib/data/farm-view"
import { aggregateFinancialHistory } from "@/lib/data/financial-history"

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

export type FinancialHistoryPoint = {
  cost: number
  farmId: string | null
  loss: number
  lotId: string | null
  month: string
  result: number
  revenue: number
}

export type FinancialTransactionType = "cost" | "loss" | "revenue"

export type FinancialTransaction = {
  amount: number
  date: string
  farmId: string | null
  lotId: string | null
  title: string
  type: FinancialTransactionType
}

export type DashboardLotCycleStage = "compra" | "engorda" | "venda"

export type DashboardCycleFunnelItem = {
  label: string
  quantity: number
  stage: DashboardLotCycleStage
  total: number
}

export type DashboardLotCycle = {
  allocatedExpenses: number
  costPerHead: number
  currentQuantity: number
  daysOnFeed: number
  initialQuantity: number
  lotId: string
  name: string
  netRevenue: number
  partialResult: number
  progressPercent: number
  resultPerHead: number
  soldQuantity: number
  species: AnimalLot["species"]
  stage: DashboardLotCycleStage
  stageLabel: string
  statusLabel: string
  statusVariant: "destructive" | "outline" | "secondary"
  totalCost: number
}

export type DashboardData = {
  animals: Animal[]
  breeds: AnimalBreed[]
  cycleFunnel: DashboardCycleFunnelItem[]
  farms: Farm[]
  financialHistory: FinancialHistoryPoint[]
  financialTimeline: FinancialTransaction[]
  healthChart: Array<{ status: string; total: number }>
  lotCycles: DashboardLotCycle[]
  lots: AnimalLot[]
  metrics: DashboardMetrics
  monthlyFinancials: MonthlyFinancial[]
  speciesChart: Array<{ species: string; total: number }>
}

export type PaginatedData<T> = {
  items: T[]
  pagination: PaginationMeta
}

export type ActivityLogFilters = {
  action?: string
  page?: number
  pageSize?: number
  resourceType?: AuditResourceType
  search?: string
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
  cycleFunnel: [],
  farms: [],
  financialHistory: [],
  financialTimeline: [],
  healthChart: [],
  lotCycles: [],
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

const cycleStageLabels: Record<DashboardLotCycleStage, string> = {
  compra: "Compra",
  engorda: "Engorda",
  venda: "Venda",
}

const cycleStageOrder: DashboardLotCycleStage[] = [
  "compra",
  "engorda",
  "venda",
]

const saleReadinessDays = 90
const lateCycleDays = 120
const msPerDay = 1000 * 60 * 60 * 24

type DashboardSaleInput = {
  average_weight_kg: number
  disclassification_discount: number
  lot_id: string
  price_per_arroba: number
  quantity_sold: number
  sale_date: string
}

type DashboardExpenseAllocationInput = {
  allocated_amount: number
  expense_id?: string
  lot_id: string
}

type DashboardLotLossInput = {
  lot_id: string
  occurred_on: string
  quantity: number
}

type DashboardAnimalLossInput = {
  lot_id: string | null
  occurred_on: string
}

function dateOnlyTime(value: string): number {
  return new Date(`${value}T00:00:00`).getTime()
}

function dateKeyFromDate(value: Date): string {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, "0")
  const day = String(value.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function daysBetweenDates(startDate: string, endDate: string): number {
  return Math.max(
    0,
    Math.floor((dateOnlyTime(endDate) - dateOnlyTime(startDate)) / msPerDay)
  )
}

function daysSinceDate(value: string, today: Date): number {
  return daysBetweenDates(value, dateKeyFromDate(today))
}

function getCycleStage(
  lot: AnimalLot,
  soldQuantity: number,
  daysOnFeed: number
): DashboardLotCycleStage {
  if (lot.quantity <= 0 || soldQuantity >= lot.initial_quantity) {
    return "venda"
  }

  if (soldQuantity === 0 && daysOnFeed <= 7) {
    return "compra"
  }

  return "engorda"
}

function getCycleStatus(
  stage: DashboardLotCycleStage,
  soldQuantity: number,
  daysOnFeed: number
): Pick<DashboardLotCycle, "statusLabel" | "statusVariant"> {
  if (stage === "venda") {
    return { statusLabel: "Ciclo fechado", statusVariant: "secondary" }
  }

  if (soldQuantity > 0) {
    return { statusLabel: "Venda parcial", statusVariant: "outline" }
  }

  if (daysOnFeed >= lateCycleDays) {
    return { statusLabel: "Gargalo", statusVariant: "destructive" }
  }

  if (daysOnFeed >= saleReadinessDays) {
    return { statusLabel: "Próximo da venda", statusVariant: "outline" }
  }

  if (stage === "compra") {
    return { statusLabel: "Entrada recente", statusVariant: "secondary" }
  }

  return { statusLabel: "Em engorda", statusVariant: "secondary" }
}

export function buildLotCycleData(
  lots: AnimalLot[],
  sales: DashboardSaleInput[],
  expenseAllocations: DashboardExpenseAllocationInput[]
): DashboardLotCycle[] {
  const allocatedExpensesByLotId = new Map<string, number>()
  const salesByLotId = new Map<
    string,
    { latestSaleDate: string | null; netRevenue: number; soldQuantity: number }
  >()
  const today = new Date()

  for (const allocation of expenseAllocations) {
    allocatedExpensesByLotId.set(
      allocation.lot_id,
      (allocatedExpensesByLotId.get(allocation.lot_id) ?? 0) +
        allocation.allocated_amount
    )
  }

  for (const sale of sales) {
    const { netRevenue } = calculateLotSaleFinancials({
      averageWeightKg: sale.average_weight_kg,
      disclassificationDiscount: sale.disclassification_discount,
      pricePerArroba: sale.price_per_arroba,
      quantitySold: sale.quantity_sold,
    })
    const current = salesByLotId.get(sale.lot_id) ?? {
      latestSaleDate: null,
      netRevenue: 0,
      soldQuantity: 0,
    }

    salesByLotId.set(sale.lot_id, {
      latestSaleDate:
        current.latestSaleDate === null || sale.sale_date > current.latestSaleDate
          ? sale.sale_date
          : current.latestSaleDate,
      netRevenue: current.netRevenue + netRevenue,
      soldQuantity: current.soldQuantity + sale.quantity_sold,
    })
  }

  return lots
    .map((lot) => {
      const salesSummary = salesByLotId.get(lot.id) ?? {
        latestSaleDate: null,
        netRevenue: 0,
        soldQuantity: 0,
      }
      const allocatedExpenses = allocatedExpensesByLotId.get(lot.id) ?? 0
      const closedCycle =
        lot.quantity <= 0 || salesSummary.soldQuantity >= lot.initial_quantity
      const daysOnFeed =
        closedCycle && salesSummary.latestSaleDate !== null
          ? daysBetweenDates(lot.entry_date, salesSummary.latestSaleDate)
          : daysSinceDate(lot.entry_date, today)
      const stage = getCycleStage(lot, salesSummary.soldQuantity, daysOnFeed)
      const totalCost = lot.initial_cost + allocatedExpenses
      const effectiveQuantity =
        lot.quantity > 0 ? lot.quantity : Math.max(1, lot.initial_quantity)
      const partialResult = salesSummary.netRevenue - totalCost
      const status = getCycleStatus(stage, salesSummary.soldQuantity, daysOnFeed)
      const progressPercent =
        stage === "venda"
          ? 100
          : Math.min(100, Math.round((daysOnFeed / saleReadinessDays) * 100))

      return {
        allocatedExpenses,
        costPerHead: totalCost / effectiveQuantity,
        currentQuantity: lot.quantity,
        daysOnFeed,
        initialQuantity: lot.initial_quantity,
        lotId: lot.id,
        name: lot.name,
        netRevenue: salesSummary.netRevenue,
        partialResult,
        progressPercent,
        resultPerHead: partialResult / effectiveQuantity,
        soldQuantity: salesSummary.soldQuantity,
        species: lot.species,
        stage,
        stageLabel: cycleStageLabels[stage],
        statusLabel: status.statusLabel,
        statusVariant: status.statusVariant,
        totalCost,
      }
    })
    .sort((a, b) => {
      if (a.stage !== b.stage) {
        return (
          cycleStageOrder.indexOf(a.stage) - cycleStageOrder.indexOf(b.stage)
        )
      }

      return b.daysOnFeed - a.daysOnFeed
    })
}

function buildCycleFunnel(
  lotCycles: DashboardLotCycle[]
): DashboardCycleFunnelItem[] {
  const totalsByStage = new Map<
    DashboardLotCycleStage,
    { quantity: number; total: number }
  >()

  for (const stage of cycleStageOrder) {
    totalsByStage.set(stage, { quantity: 0, total: 0 })
  }

  for (const cycle of lotCycles) {
    const current = totalsByStage.get(cycle.stage) ?? { quantity: 0, total: 0 }
    const stageQuantity =
      cycle.stage === "venda" ? cycle.initialQuantity : cycle.currentQuantity

    totalsByStage.set(cycle.stage, {
      quantity: current.quantity + stageQuantity,
      total: current.total + 1,
    })
  }

  return cycleStageOrder.map((stage) => {
    const totals = totalsByStage.get(stage) ?? { quantity: 0, total: 0 }

    return {
      label: cycleStageLabels[stage],
      quantity: totals.quantity,
      stage,
      total: totals.total,
    }
  })
}

function addFinancialHistoryValue(
  map: Map<string, FinancialHistoryPoint>,
  input: {
    cost?: number
    farmId: string | null
    loss?: number
    lotId: string | null
    month: string
    revenue?: number
  }
) {
  const key = `${input.month}:${input.farmId ?? "none"}:${input.lotId ?? "none"}`
  const current =
    map.get(key) ??
    ({
      cost: 0,
      farmId: input.farmId,
      loss: 0,
      lotId: input.lotId,
      month: input.month,
      result: 0,
      revenue: 0,
    } satisfies FinancialHistoryPoint)
  const next = {
    ...current,
    cost: current.cost + (input.cost ?? 0),
    loss: current.loss + (input.loss ?? 0),
    revenue: current.revenue + (input.revenue ?? 0),
  }

  next.result = next.revenue - next.cost - next.loss
  map.set(key, next)
}

export function buildFinancialHistory({
  animalLosses,
  animals,
  expenseAllocations,
  expenses,
  lotLosses,
  lots,
  sales,
}: {
  animalLosses: DashboardAnimalLossInput[]
  animals: Array<{
    entry_date: string
    farm_id: string | null
    initial_cost: number
    lot_id: string | null
  }>
  expenseAllocations: DashboardExpenseAllocationInput[]
  expenses: Array<{ amount: number; expense_date: string; id: string }>
  lotLosses: DashboardLotLossInput[]
  lots: AnimalLot[]
  sales: Array<{
    average_weight_kg: number
    disclassification_discount: number
    lot_id: string
    price_per_arroba: number
    quantity_sold: number
    sale_date: string
  }>
}): FinancialHistoryPoint[] {
  const history = new Map<string, FinancialHistoryPoint>()
  const lotById = new Map(lots.map((lot) => [lot.id, lot]))
  const expenseById = new Map(expenses.map((expense) => [expense.id, expense]))

  for (const lot of lots) {
    if (lot.initial_cost <= 0) continue

    addFinancialHistoryValue(history, {
      cost: lot.initial_cost,
      farmId: lot.farm_id,
      lotId: lot.id,
      month: lot.entry_date.substring(0, 7),
    })
  }

  for (const animal of animals) {
    if (animal.lot_id !== null || animal.initial_cost <= 0) continue

    addFinancialHistoryValue(history, {
      cost: animal.initial_cost,
      farmId: animal.farm_id,
      lotId: null,
      month: animal.entry_date.substring(0, 7),
    })
  }

  for (const allocation of expenseAllocations) {
    const expense = allocation.expense_id
      ? expenseById.get(allocation.expense_id)
      : undefined
    const lot = lotById.get(allocation.lot_id)

    if (!expense) continue

    addFinancialHistoryValue(history, {
      cost: allocation.allocated_amount,
      farmId: lot?.farm_id ?? null,
      lotId: allocation.lot_id,
      month: expense.expense_date.substring(0, 7),
    })
  }

  for (const sale of sales) {
    const lot = lotById.get(sale.lot_id)
    const { netRevenue } = calculateLotSaleFinancials({
      averageWeightKg: sale.average_weight_kg,
      disclassificationDiscount: sale.disclassification_discount,
      pricePerArroba: sale.price_per_arroba,
      quantitySold: sale.quantity_sold,
    })

    addFinancialHistoryValue(history, {
      farmId: lot?.farm_id ?? null,
      lotId: sale.lot_id,
      month: sale.sale_date.substring(0, 7),
      revenue: netRevenue,
    })
  }

  for (const loss of lotLosses) {
    const lot = lotById.get(loss.lot_id)

    if (!lot) continue

    addFinancialHistoryValue(history, {
      farmId: lot.farm_id,
      loss:
        (lot.initial_cost / Math.max(1, lot.initial_quantity)) * loss.quantity,
      lotId: loss.lot_id,
      month: loss.occurred_on.substring(0, 7),
    })
  }

  for (const loss of animalLosses) {
    if (!loss.lot_id) continue

    const lot = lotById.get(loss.lot_id)

    if (!lot) continue

    addFinancialHistoryValue(history, {
      farmId: lot.farm_id,
      loss: lot.initial_cost / Math.max(1, lot.initial_quantity),
      lotId: loss.lot_id,
      month: loss.occurred_on.substring(0, 7),
    })
  }

  return Array.from(history.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  )
}

export function buildFinancialTimeline({
  animalLosses,
  animals,
  expenseAllocations,
  expenses,
  lotLosses,
  lots,
  sales,
}: {
  animalLosses: DashboardAnimalLossInput[]
  animals: Array<{
    entry_date: string
    farm_id: string | null
    initial_cost: number
    lot_id: string | null
  }>
  expenseAllocations: DashboardExpenseAllocationInput[]
  expenses: Array<{ amount: number; expense_date: string; id: string }>
  lotLosses: DashboardLotLossInput[]
  lots: AnimalLot[]
  sales: Array<{
    average_weight_kg: number
    disclassification_discount: number
    lot_id: string
    price_per_arroba: number
    quantity_sold: number
    sale_date: string
  }>
}): FinancialTransaction[] {
  const transactions: FinancialTransaction[] = []
  const lotById = new Map(lots.map((lot) => [lot.id, lot]))
  const expenseById = new Map(expenses.map((expense) => [expense.id, expense]))

  for (const lot of lots) {
    if (lot.initial_cost <= 0) continue

    transactions.push({
      amount: lot.initial_cost,
      date: lot.entry_date,
      farmId: lot.farm_id,
      lotId: lot.id,
      title: `Compra · ${lot.name}`,
      type: "cost",
    })
  }

  for (const animal of animals) {
    if (animal.lot_id !== null || animal.initial_cost <= 0) continue

    transactions.push({
      amount: animal.initial_cost,
      date: animal.entry_date,
      farmId: animal.farm_id,
      lotId: null,
      title: "Compra · animal avulso",
      type: "cost",
    })
  }

  for (const allocation of expenseAllocations) {
    const expense = allocation.expense_id
      ? expenseById.get(allocation.expense_id)
      : undefined
    const lot = lotById.get(allocation.lot_id)

    if (!expense) continue

    transactions.push({
      amount: allocation.allocated_amount,
      date: expense.expense_date,
      farmId: lot?.farm_id ?? null,
      lotId: allocation.lot_id,
      title: `Despesa · ${lot?.name ?? "lote"}`,
      type: "cost",
    })
  }

  for (const sale of sales) {
    const lot = lotById.get(sale.lot_id)
    const { netRevenue } = calculateLotSaleFinancials({
      averageWeightKg: sale.average_weight_kg,
      disclassificationDiscount: sale.disclassification_discount,
      pricePerArroba: sale.price_per_arroba,
      quantitySold: sale.quantity_sold,
    })

    transactions.push({
      amount: netRevenue,
      date: sale.sale_date,
      farmId: lot?.farm_id ?? null,
      lotId: sale.lot_id,
      title: `Venda · ${lot?.name ?? "lote"}`,
      type: "revenue",
    })
  }

  for (const loss of lotLosses) {
    const lot = lotById.get(loss.lot_id)

    if (!lot) continue

    transactions.push({
      amount:
        (lot.initial_cost / Math.max(1, lot.initial_quantity)) * loss.quantity,
      date: loss.occurred_on,
      farmId: lot.farm_id,
      lotId: loss.lot_id,
      title: `Perda · ${lot.name}`,
      type: "loss",
    })
  }

  for (const loss of animalLosses) {
    if (!loss.lot_id) continue

    const lot = lotById.get(loss.lot_id)

    if (!lot) continue

    transactions.push({
      amount: lot.initial_cost / Math.max(1, lot.initial_quantity),
      date: loss.occurred_on,
      farmId: lot.farm_id,
      lotId: loss.lot_id,
      title: `Perda · ${lot.name}`,
      type: "loss",
    })
  }

  return transactions
    .filter((transaction) => transaction.amount > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
}

function buildDashboardData(
  farms: Farm[],
  animals: Animal[],
  breeds: AnimalBreed[],
  lots: AnimalLot[],
  expenses: Array<{ amount: number }>,
  sales: DashboardSaleInput[],
  expenseAllocations: DashboardExpenseAllocationInput[]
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
  const lotCycles = buildLotCycleData(lots, sales, expenseAllocations)

  return {
    animals,
    breeds,
    cycleFunnel: buildCycleFunnel(lotCycles),
    farms,
    financialHistory: [],
    financialTimeline: [],
    healthChart: Array.from(healthTotals, ([status, total]) => ({
      status,
      total,
    })),
    lotCycles,
    lots,
    metrics: {
      animalCount,
      expenseTotal,
      farmCount: farms.length,
      lotCount: lots.length,
      recentEntryCount: recentAnimalCount + recentLotAnimalCount,
      salesCount: sales.length,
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
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
  const allocationsPromise = context.supabase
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

export async function getDashboardData(options: {
  farmId?: string | null
} = {}): Promise<AgroDataResult<DashboardData>> {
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
    .order("created_at", { ascending: false })

  const lotsPromise = context.supabase
    .from("animal_lots")
    .select("*")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
  const animalsPromise = context.supabase
    .from("animals")
    .select("*")
    .eq("is_active", true)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
  const breedsPromise = context.supabase
    .from("animal_breeds")
    .select("*")
    .order("species", { ascending: true })
    .order("name", { ascending: true })
  const expensesPromise = context.supabase
    .from("expenses")
    .select("id, amount, expense_date")
  const expenseAllocationsPromise = context.supabase
    .from("expense_allocations")
    .select("expense_id, lot_id, allocated_amount")
  const salesPromise = context.supabase
    .from("lot_sales")
    .select("id, lot_id, sale_date, price_per_arroba, average_weight_kg, disclassification_discount, quantity_sold")
  const lotLossesPromise = context.supabase
    .from("animal_lot_losses")
    .select("lot_id, occurred_on, quantity")
  const animalLossesPromise = context.supabase
    .from("animal_losses")
    .select("lot_id, occurred_on")

  const [
    farmsResult,
    animalsResult,
    breedsResult,
    lotsResult,
    expensesResult,
    expenseAllocationsResult,
    salesResult,
    lotLossesResult,
    animalLossesResult,
  ] = await Promise.all([
    farmsPromise,
    animalsPromise,
    breedsPromise,
    lotsPromise,
    expensesPromise,
    expenseAllocationsPromise,
    salesPromise,
    lotLossesPromise,
    animalLossesPromise,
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

  if (expensesResult.error) {
    errors.push(expensesLoadError(expensesResult.error))
  }

  if (expenseAllocationsResult.error) {
    errors.push(expensesLoadError(expenseAllocationsResult.error))
  }

  if (salesResult.error) {
    errors.push(
      isMissingSupabaseTable(salesResult.error, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel carregar as vendas dos lotes."
    )
  }

  if (lotLossesResult.error || animalLossesResult.error) {
    errors.push("Nao foi possivel carregar as baixas para o historico financeiro.")
  }

  const rawFarms = farmsResult.data ?? []
  const rawLots = lotsResult.data ?? []
  const rawAnimals = animalsResult.data ?? []
  const selectedFarmId = resolveFarmViewId(
    { farmId: options.farmId ?? undefined },
    rawFarms
  )
  const farms = filterFarmsByView(rawFarms, selectedFarmId)
  const lots = filterLotsByFarm(rawLots, selectedFarmId)
  const animals = filterAnimalsByFarm(rawAnimals, rawLots, selectedFarmId)
  const expenses = (expensesResult.data ?? []) as Array<{
    amount: number
    expense_date: string
    id: string
  }>
  const sales = filterSalesByFarm(
    (salesResult.data ?? []) as Array<{
      average_weight_kg: number
      disclassification_discount: number
      lot_id: string
      price_per_arroba: number
      quantity_sold: number
      sale_date: string
    }>,
    rawLots,
    selectedFarmId
  )
  const expenseData = filterExpenseDataByFarm(
    {
      allocations: (expenseAllocationsResult.data ?? []) as Array<{
        allocated_amount: number
        expense_id: string
        lot_id: string
      }>,
      expenses,
    },
    rawLots,
    selectedFarmId
  )
  const expenseAllocations = expenseData.allocations as Array<{
    allocated_amount: number
    expense_id: string
    lot_id: string
  }>
  const filteredLosses = filterLossesDataByFarm(
    {
      animalLosses: (animalLossesResult.data ?? []) as DashboardAnimalLossInput[],
      lotLosses: (lotLossesResult.data ?? []) as DashboardLotLossInput[],
    },
    rawLots,
    rawAnimals,
    selectedFarmId
  )

  const baseData = buildDashboardData(
    farms,
    animals,
    breedsResult.data ?? [],
    lots,
    expenseData.expenses,
    sales,
    expenseAllocations
  )

  const financialHistory = buildFinancialHistory({
    animalLosses: filteredLosses.animalLosses,
    animals,
    expenseAllocations,
    expenses: expenseData.expenses,
    lotLosses: filteredLosses.lotLosses,
    lots,
    sales,
  })
  const financialTimeline = buildFinancialTimeline({
    animalLosses: filteredLosses.animalLosses,
    animals,
    expenseAllocations,
    expenses: expenseData.expenses,
    lotLosses: filteredLosses.lotLosses,
    lots,
    sales,
  })
  const monthlyFinancials = aggregateFinancialHistory({
    history: financialHistory,
    period: "6",
  }).map(({ cost, month, result, revenue }) => ({
    cost,
    month,
    result,
    revenue,
  }))

  const data: DashboardData = {
    ...baseData,
    financialHistory,
    financialTimeline,
    monthlyFinancials,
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

export const getActivityLogs = cache(
  async (
    filters: ActivityLogFilters = {}
  ): Promise<AgroDataResult<PaginatedData<ActivityLog>>> => {
    const context = await getAuthenticatedDataContext()
    const page = Math.max(1, filters.page ?? 1)
    const pageSize = Math.min(Math.max(1, filters.pageSize ?? 25), 100)
    const pagination = {
      from: (page - 1) * pageSize,
      page,
      pageSize,
      to: page * pageSize - 1,
    }
    const emptyData = {
      items: [],
      pagination: paginationMeta(0, pagination),
    }

    if (context.status === "unconfigured") {
      return emptyForMissingConfig(emptyData)
    }

    if (context.status === "unauthenticated") {
      return emptyForInvalidSession(emptyData)
    }

    let query = context.supabase
      .from("activity_logs")
      .select("*", { count: "exact" })

    const search = filters.search?.trim()

    if (search) {
      const escapedSearch = search.replaceAll("%", "\\%").replaceAll("_", "\\_")
      query = query.or(
        `resource_name.ilike.%${escapedSearch}%,resource_type.ilike.%${escapedSearch}%,action.ilike.%${escapedSearch}%`
      )
    }

    if (filters.action) {
      query = query.eq("action", filters.action)
    }

    if (filters.resourceType) {
      query = query.in(
        "resource_type",
        auditResourceTypeFilterValues(filters.resourceType)
      )
    }

    const { count, data, error } = await query
      .order("created_at", { ascending: false })
      .range(pagination.from, pagination.to)

    if (error) {
      return {
        data: emptyData,
        error: "Nao foi possivel carregar os logs de atividade.",
        isConfigured: true,
      }
    }

    return {
      data: {
        items: data ?? [],
        pagination: paginationMeta(count, pagination),
      },
      error: null,
      isConfigured: true,
    }
  }
)
