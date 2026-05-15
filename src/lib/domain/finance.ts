import { funruralRates } from "@/lib/schemas/agro"

export const defaultGmdProjection = {
  breed: "Nelore",
  category: "Femea / Novilha",
  dailyGainKg: 0.6,
  system: "Brasil a pasto com proteico 0,30",
} as const

export type LotSaleFinancialInput = {
  averageWeightKg: number
  disclassificationDiscount?: number
  pricePerArroba: number
  quantitySold: number
}

export type LotSaleFinancials = {
  arrobasSold: number
  funruralAmount: number
  grossRevenue: number
  netRevenue: number
  revenueAfterFunrural: number
}

export type ExpenseAllocationMethod = "cabecas" | "peso"

export type ExpenseAllocationLot = {
  entryWeightKg: number
  lotId: string
  quantity: number
}

export type ExpenseAllocationResult = {
  allocatedAmount: number
  basisValue: number
  lotId: string
}

export type LotMarginLotInput = {
  ageRange?: string
  entryWeightKg: number
  id: string
  initialCost: number
  initialQuantity: number
  name: string
  quantity: number
  sex?: string
  species?: string
}

export type LotMarginSaleInput = {
  averageWeightKg: number
  disclassificationDiscount: number
  lotId: string
  pricePerArroba: number
  quantitySold: number
  saleDate?: string
}

export type LotMarginExpenseAllocationInput = {
  allocatedAmount: number
  lotId: string
}

export type LotMarginReferenceInput = {
  ageRange?: string
  pricePerArroba: number
  saleMonth?: string
  sex?: string
  species?: string
}

export type LotMarginPriceSource =
  | "historico_lote"
  | "referencia_perfil"
  | "referencia_geral"
  | "sem_referencia"

export type LotMarginSummary = {
  allocatedExpenses: number
  breakEvenPricePerArroba: number | null
  costPerActiveHead: number
  currentQuantity: number
  estimatedPricePerArroba: number | null
  expectedArrobas: number
  initialCost: number
  initialQuantity: number
  lotId: string
  marginPercent: number | null
  name: string
  priceSource: LotMarginPriceSource
  projectedMargin: number
  projectedRemainingRevenue: number
  projectedRevenue: number
  realizedRevenue: number
  soldQuantity: number
  status: "lucro" | "prejuizo" | "sem_preco"
  totalCost: number
}

export type LotGmdLotInput = {
  entryDate: string
  entryWeightKg: number
  id: string
  initialQuantity?: number
  name: string
  quantity?: number
}

export type LotGmdSaleInput = {
  averageWeightKg: number
  liveWeightKg?: number | null
  lotId: string
  quantitySold?: number
  saleDate: string
}

export type LotGmdStatus =
  | "acima_meta"
  | "abaixo_meta"
  | "em_meta"
  | "historico_parcial"

export type LotGmdSummary = {
  actualDailyGainKg: number | null
  daysObserved: number
  deviationKg: number | null
  entryWeightKg: number
  lotId: string
  name: string
  observedWeightKg: number
  status: LotGmdStatus
  targetDailyGainKg: number
  targetWeightKg: number
}

export type LotCostPerArrobaLotInput = {
  entryDate: string
  entryWeightKg: number
  id: string
  initialCost: number
  initialQuantity: number
  name: string
}

export type LotCostPerArrobaExpenseInput = {
  allocatedAmount: number
  expenseDate: string
  lotId: string
}

export type LotCostPerArrobaSaleInput = {
  averageWeightKg: number
  lotId: string
  saleDate: string
}

export type LotCostPerArrobaStatus =
  | "acima_meta"
  | "dentro_meta"
  | "sem_arroba"

export type LotCostPerArrobaWeeklyPoint = {
  costPerProducedArroba: number | null
  cumulativeCost: number
  producedArrobas: number
  week: string
}

export type LotCostPerArrobaSummary = {
  costPerProducedArroba: number | null
  daysObserved: number
  lotId: string
  name: string
  observedWeightKg: number
  producedArrobas: number
  status: LotCostPerArrobaStatus
  targetCostPerArroba: number
  totalCost: number
  weeklySeries: LotCostPerArrobaWeeklyPoint[]
}

export type ProjectedCashFlowLotInput = {
  entryDate: string
  entryWeightKg: number
  farmId: string | null
  farmName?: string
  id: string
  name: string
  quantity: number
}

export type ProjectedCashFlowCosts = {
  feedPerHead: number
  handlingPerHead: number
  healthPerHead: number
  operatingPerHead: number
}

export type ProjectedCashFlowWeek = {
  cumulativeBalance: number
  date: string
  inflow: number
  lotCount: number
  net: number
  outflowFeed: number
  outflowHandling: number
  outflowHealth: number
  outflowOperating: number
  totalOutflow: number
  week: number
}

export type FeedingSaleScenarioInput = {
  daysOnFeed: number
  initialWeightKg: number
  purchasePricePerKg: number
  quantity: number
  salePricePerArroba: number
  targetDailyGainKg: number
  weeklyCostPerHead: number
}

export type FeedingSaleScenarioResult = {
  breakEvenPricePerArroba: number | null
  finalWeightKg: number
  grossRevenue: number
  marginPercent: number | null
  netRevenue: number
  operatingCost: number
  profit: number
  purchaseCost: number
  totalCost: number
}

export type FeedingSaleSensitivityCell = {
  dailyGainKg: number
  profit: number
  salePricePerArroba: number
}

export type LotRiskSeverity = "verde" | "amarelo" | "vermelho"

export type LotRiskAlert = {
  category: "financeiro" | "zootecnico"
  message: string
  metric: string
  severity: Exclude<LotRiskSeverity, "verde">
}

export type LotRiskInput = {
  actualDailyGainKg: number | null
  costPerProducedArroba: number | null
  currentQuantity: number
  initialQuantity: number
  lotId: string
  marginPercent: number | null
  name: string
  projectedMargin: number
  targetCostPerArroba: number
  targetDailyGainKg: number
  totalLosses: number
}

export type LotRiskThresholds = {
  marginWarningPercent: number
  mortalityRedPercent: number
  mortalityYellowPercent: number
}

export type LotRiskSummary = {
  alerts: LotRiskAlert[]
  lotId: string
  mortalityPercent: number
  name: string
  severity: LotRiskSeverity
}

export type LotBenchmarkLotInput = {
  currentQuantity: number
  entryDate: string
  farmId: string | null
  farmName?: string
  id: string
  name: string
}

export type LotBenchmarkRow = {
  costPerProducedArroba: number | null
  cycleStatus: "atual" | "historico"
  entryDate: string
  farmId: string | null
  farmName: string
  gmdKgPerDay: number | null
  lotId: string
  margin: number
  name: string
  rankCost: number
  rankGmd: number
  rankMargin: number
  season: string
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function roundDecimal(value: number, decimals = 2): number {
  const factor = 10 ** decimals

  return Math.round((value + Number.EPSILON) * factor) / factor
}

function dateOnly(value: string): Date {
  return new Date(`${value}T00:00:00`)
}

function dateKey(value: Date): string {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, "0")
  const day = String(value.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function addDays(value: Date, days: number): Date {
  const next = new Date(value)
  next.setDate(next.getDate() + days)

  return next
}

function daysBetweenDates(start: string, end: string): number {
  const diff = dateOnly(end).getTime() - dateOnly(start).getTime()

  return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)))
}

function elapsedDaysBetweenDates(start: string, end: string): number {
  const diff = dateOnly(end).getTime() - dateOnly(start).getTime()

  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)))
}

function average(values: number[]): number | null {
  if (values.length === 0) {
    return null
  }

  return values.reduce((total, value) => total + value, 0) / values.length
}

function latestSale(
  sales: LotMarginSaleInput[]
): LotMarginSaleInput | undefined {
  return [...sales].sort((a, b) =>
    (b.saleDate ?? "").localeCompare(a.saleDate ?? "")
  )[0]
}

function latestGmdSale(sales: LotGmdSaleInput[]): LotGmdSaleInput | undefined {
  return [...sales].sort((a, b) => b.saleDate.localeCompare(a.saleDate))[0]
}

function latestCostSale(
  sales: LotCostPerArrobaSaleInput[]
): LotCostPerArrobaSaleInput | undefined {
  return [...sales].sort((a, b) => b.saleDate.localeCompare(a.saleDate))[0]
}

function pickEstimatedPricePerArroba({
  lot,
  references,
  sales,
}: {
  lot: LotMarginLotInput
  references: LotMarginReferenceInput[]
  sales: LotMarginSaleInput[]
}): {
  price: number | null
  source: LotMarginPriceSource
} {
  const latestLotSale = latestSale(sales)

  if (latestLotSale) {
    return {
      price: latestLotSale.pricePerArroba,
      source: "historico_lote",
    }
  }

  const profileReferences = references.filter(
    (reference) =>
      reference.species === lot.species &&
      reference.sex === lot.sex &&
      reference.ageRange === lot.ageRange
  )
  const profileAverage = average(
    profileReferences.map((reference) => reference.pricePerArroba)
  )

  if (profileAverage !== null) {
    return {
      price: profileAverage,
      source: "referencia_perfil",
    }
  }

  const generalAverage = average(
    references.map((reference) => reference.pricePerArroba)
  )

  if (generalAverage !== null) {
    return {
      price: generalAverage,
      source: "referencia_geral",
    }
  }

  return {
    price: null,
    source: "sem_referencia",
  }
}

export function calculateLotSaleFinancials(
  input: LotSaleFinancialInput
): LotSaleFinancials {
  const arrobasSold = (input.quantitySold * input.averageWeightKg) / 15
  const grossRevenue = arrobasSold * input.pricePerArroba
  const funruralAmount = grossRevenue * funruralRates.total
  const revenueAfterFunrural = grossRevenue - funruralAmount
  const netRevenue =
    revenueAfterFunrural - (input.disclassificationDiscount ?? 0)

  return {
    arrobasSold,
    funruralAmount,
    grossRevenue,
    netRevenue,
    revenueAfterFunrural,
  }
}

export function isDiscountAboveSaleRevenue(
  input: LotSaleFinancialInput
): boolean {
  return (
    (input.disclassificationDiscount ?? 0) >
    calculateLotSaleFinancials(input).revenueAfterFunrural
  )
}

export function calculateBreakEvenPricePerArroba({
  averageWeightKg,
  disclassificationDiscount = 0,
  quantitySold,
  totalCost,
}: {
  averageWeightKg: number
  disclassificationDiscount?: number
  quantitySold: number
  totalCost: number
}): number | null {
  const arrobasSold = (quantitySold * averageWeightKg) / 15
  const retainedRevenueRate = 1 - funruralRates.total

  if (arrobasSold <= 0 || retainedRevenueRate <= 0) {
    return null
  }

  return (totalCost + disclassificationDiscount) / retainedRevenueRate / arrobasSold
}

export function calculateRestoredLotQuantity({
  currentQuantity,
  initialQuantity,
  quantitySold,
}: {
  currentQuantity: number
  initialQuantity: number
  quantitySold: number
}): number {
  return Math.min(initialQuantity, currentQuantity + quantitySold)
}

export function allocateExpenseByLot({
  amount,
  lots,
  method,
}: {
  amount: number
  lots: ExpenseAllocationLot[]
  method: ExpenseAllocationMethod
}): ExpenseAllocationResult[] {
  if (lots.length === 0) {
    throw new Error("Selecione ao menos um lote para rateio.")
  }

  const lotIds = new Set(lots.map((lot) => lot.lotId))

  if (lotIds.size !== lots.length) {
    throw new Error("Existem lotes repetidos no rateio.")
  }

  const orderedLots = [...lots].sort((a, b) => a.lotId.localeCompare(b.lotId))
  const basisByLot = orderedLots.map((lot) => ({
    basisValue:
      method === "cabecas" ? lot.quantity : lot.quantity * lot.entryWeightKg,
    lotId: lot.lotId,
  }))
  const totalBasis = basisByLot.reduce(
    (total, lot) => total + lot.basisValue,
    0
  )

  if (totalBasis <= 0) {
    throw new Error(
      "Todos os lotes selecionados precisam ter saldo ou peso para rateio."
    )
  }

  const amountCents = Math.round(amount * 100)
  let allocatedCents = 0

  return basisByLot.map((lot, index) => {
    const cents =
      index === basisByLot.length - 1
        ? amountCents - allocatedCents
        : Math.round((amountCents * lot.basisValue) / totalBasis)

    allocatedCents += cents

    return {
      allocatedAmount: roundCurrency(cents / 100),
      basisValue: lot.basisValue,
      lotId: lot.lotId,
    }
  })
}

export function buildLotMarginSummaries({
  expenseAllocations,
  lots,
  references = [],
  sales,
}: {
  expenseAllocations: LotMarginExpenseAllocationInput[]
  lots: LotMarginLotInput[]
  references?: LotMarginReferenceInput[]
  sales: LotMarginSaleInput[]
}): LotMarginSummary[] {
  const allocatedExpensesByLotId = new Map<string, number>()
  const salesByLotId = new Map<string, LotMarginSaleInput[]>()

  for (const allocation of expenseAllocations) {
    allocatedExpensesByLotId.set(
      allocation.lotId,
      (allocatedExpensesByLotId.get(allocation.lotId) ?? 0) +
        allocation.allocatedAmount
    )
  }

  for (const sale of sales) {
    const current = salesByLotId.get(sale.lotId) ?? []
    current.push(sale)
    salesByLotId.set(sale.lotId, current)
  }

  return lots
    .map((lot) => {
      const lotSales = salesByLotId.get(lot.id) ?? []
      const latestLotSale = latestSale(lotSales)
      const soldQuantity = lotSales.reduce(
        (total, sale) => total + sale.quantitySold,
        0
      )
      const realizedRevenue = lotSales.reduce((total, sale) => {
        const { netRevenue } = calculateLotSaleFinancials({
          averageWeightKg: sale.averageWeightKg,
          disclassificationDiscount: sale.disclassificationDiscount,
          pricePerArroba: sale.pricePerArroba,
          quantitySold: sale.quantitySold,
        })

        return total + netRevenue
      }, 0)
      const allocatedExpenses = allocatedExpensesByLotId.get(lot.id) ?? 0
      const totalCost = lot.initialCost + allocatedExpenses
      const estimatedPrice = pickEstimatedPricePerArroba({
        lot,
        references,
        sales: lotSales,
      })
      const estimatedAverageWeightKg =
        latestLotSale?.averageWeightKg ?? lot.entryWeightKg
      const expectedArrobas =
        lot.quantity > 0 ? (lot.quantity * estimatedAverageWeightKg) / 15 : 0
      const projectedRemainingRevenue =
        estimatedPrice.price !== null && lot.quantity > 0
          ? calculateLotSaleFinancials({
              averageWeightKg: estimatedAverageWeightKg,
              pricePerArroba: estimatedPrice.price,
              quantitySold: lot.quantity,
            }).netRevenue
          : 0
      const projectedRevenue = realizedRevenue + projectedRemainingRevenue
      const projectedMargin = projectedRevenue - totalCost
      const remainingCostToRecover = Math.max(0, totalCost - realizedRevenue)
      const breakEvenPricePerArroba =
        lot.quantity > 0
          ? calculateBreakEvenPricePerArroba({
              averageWeightKg: estimatedAverageWeightKg,
              quantitySold: lot.quantity,
              totalCost: remainingCostToRecover,
            })
          : null
      const marginPercent =
        projectedRevenue > 0 ? projectedMargin / projectedRevenue : null
      const status: LotMarginSummary["status"] =
        estimatedPrice.price === null && lot.quantity > 0
          ? "sem_preco"
          : projectedMargin >= 0
            ? "lucro"
            : "prejuizo"

      return {
        allocatedExpenses: roundCurrency(allocatedExpenses),
        breakEvenPricePerArroba:
          breakEvenPricePerArroba === null
            ? null
            : roundCurrency(breakEvenPricePerArroba),
        costPerActiveHead: roundCurrency(
          totalCost / Math.max(1, lot.quantity || lot.initialQuantity)
        ),
        currentQuantity: lot.quantity,
        estimatedPricePerArroba:
          estimatedPrice.price === null
            ? null
            : roundCurrency(estimatedPrice.price),
        expectedArrobas: roundCurrency(expectedArrobas),
        initialCost: roundCurrency(lot.initialCost),
        initialQuantity: lot.initialQuantity,
        lotId: lot.id,
        marginPercent,
        name: lot.name,
        priceSource: estimatedPrice.source,
        projectedMargin: roundCurrency(projectedMargin),
        projectedRemainingRevenue: roundCurrency(projectedRemainingRevenue),
        projectedRevenue: roundCurrency(projectedRevenue),
        realizedRevenue: roundCurrency(realizedRevenue),
        soldQuantity,
        status,
        totalCost: roundCurrency(totalCost),
      }
    })
    .sort((a, b) => a.projectedMargin - b.projectedMargin)
}

export function buildLotGmdSummaries({
  lots,
  sales,
  targetDailyGainKg,
  today = new Date(),
}: {
  lots: LotGmdLotInput[]
  sales: LotGmdSaleInput[]
  targetDailyGainKg: number
  today?: Date
}): LotGmdSummary[] {
  const salesByLotId = new Map<string, LotGmdSaleInput[]>()
  const todayKey = dateKey(today)

  for (const sale of sales) {
    const current = salesByLotId.get(sale.lotId) ?? []
    current.push(sale)
    salesByLotId.set(sale.lotId, current)
  }

  return lots
    .map((lot) => {
      const lotSales = salesByLotId.get(lot.id) ?? []
      const latestSaleForLot = latestGmdSale(lotSales)
      const soldQuantity = lotSales.reduce(
        (total, sale) => total + (sale.quantitySold ?? 0),
        0
      )
      const closedCycle =
        (typeof lot.quantity === "number" && lot.quantity <= 0) ||
        (typeof lot.initialQuantity === "number" &&
          soldQuantity >= lot.initialQuantity)
      const observedDate =
        closedCycle && latestSaleForLot ? latestSaleForLot.saleDate : todayKey
      const daysObserved = elapsedDaysBetweenDates(lot.entryDate, observedDate)
      const closedCycleLiveWeightKg =
        closedCycle && typeof latestSaleForLot?.liveWeightKg === "number"
          ? latestSaleForLot.liveWeightKg
          : null
      const observedWeightKg = closedCycleLiveWeightKg ?? lot.entryWeightKg
      const hasClosedCycleLiveWeight = closedCycleLiveWeightKg !== null
      const actualDailyGainKg =
        hasClosedCycleLiveWeight && daysObserved > 0
          ? (observedWeightKg - lot.entryWeightKg) / daysObserved
          : null
      const targetWeightKg =
        lot.entryWeightKg + targetDailyGainKg * daysObserved
      const deviationKg =
        actualDailyGainKg === null ? null : observedWeightKg - targetWeightKg
      const status: LotGmdStatus =
        actualDailyGainKg === null
          ? "historico_parcial"
          : actualDailyGainKg < targetDailyGainKg * 0.95
            ? "abaixo_meta"
            : actualDailyGainKg > targetDailyGainKg * 1.05
              ? "acima_meta"
              : "em_meta"

      return {
        actualDailyGainKg:
          actualDailyGainKg === null ? null : roundDecimal(actualDailyGainKg),
        daysObserved,
        deviationKg: deviationKg === null ? null : roundDecimal(deviationKg, 1),
        entryWeightKg: roundDecimal(lot.entryWeightKg, 1),
        lotId: lot.id,
        name: lot.name,
        observedWeightKg: roundDecimal(observedWeightKg, 1),
        status,
        targetDailyGainKg: roundDecimal(targetDailyGainKg),
        targetWeightKg: roundDecimal(targetWeightKg, 1),
      }
    })
    .sort((a, b) => {
      if (a.status !== b.status) {
        const order: Record<LotGmdStatus, number> = {
          abaixo_meta: 0,
          historico_parcial: 1,
          em_meta: 2,
          acima_meta: 3,
        }

        return order[a.status] - order[b.status]
      }

      return (a.deviationKg ?? 0) - (b.deviationKg ?? 0)
    })
}

function calculateProducedArrobas({
  currentWeightKg,
  entryWeightKg,
  quantity,
}: {
  currentWeightKg: number
  entryWeightKg: number
  quantity: number
}): number {
  return Math.max(0, ((currentWeightKg - entryWeightKg) * quantity) / 15)
}

function buildWeeklyCostSeries({
  expenses,
  lot,
  observedDate,
  observedWeightKg,
  targetDailyGainKg,
}: {
  expenses: LotCostPerArrobaExpenseInput[]
  lot: LotCostPerArrobaLotInput
  observedDate: string
  observedWeightKg: number
  targetDailyGainKg: number
}): LotCostPerArrobaWeeklyPoint[] {
  const points: LotCostPerArrobaWeeklyPoint[] = []
  const start = dateOnly(lot.entryDate)
  const end = dateOnly(observedDate)
  const measuredDailyGainKg =
    (observedWeightKg - lot.entryWeightKg) /
    daysBetweenDates(lot.entryDate, observedDate)

  for (
    let current = new Date(start);
    current <= end;
    current.setDate(current.getDate() + 7)
  ) {
    const week = dateKey(current)
    const days = daysBetweenDates(lot.entryDate, week)
    const cumulativeExpense = expenses
      .filter((expense) => expense.expenseDate <= week)
      .reduce((total, expense) => total + expense.allocatedAmount, 0)
    const cumulativeCost = lot.initialCost + cumulativeExpense
    const dailyGainKg =
      Number.isFinite(measuredDailyGainKg) && measuredDailyGainKg > 0
        ? measuredDailyGainKg
        : targetDailyGainKg
    const currentWeightKg = lot.entryWeightKg + dailyGainKg * days
    const producedArrobas = calculateProducedArrobas({
      currentWeightKg,
      entryWeightKg: lot.entryWeightKg,
      quantity: lot.initialQuantity,
    })
    const costPerProducedArroba =
      producedArrobas > 0 ? cumulativeCost / producedArrobas : null

    points.push({
      costPerProducedArroba:
        costPerProducedArroba === null
          ? null
          : roundCurrency(costPerProducedArroba),
      cumulativeCost: roundCurrency(cumulativeCost),
      producedArrobas: roundDecimal(producedArrobas, 1),
      week,
    })
  }

  return points
}

export function buildLotCostPerArrobaSummaries({
  expenseAllocations,
  lots,
  sales,
  targetCostPerArroba,
  targetDailyGainKg,
  today = new Date(),
}: {
  expenseAllocations: LotCostPerArrobaExpenseInput[]
  lots: LotCostPerArrobaLotInput[]
  sales: LotCostPerArrobaSaleInput[]
  targetCostPerArroba: number
  targetDailyGainKg: number
  today?: Date
}): LotCostPerArrobaSummary[] {
  const expensesByLotId = new Map<string, LotCostPerArrobaExpenseInput[]>()
  const salesByLotId = new Map<string, LotCostPerArrobaSaleInput[]>()
  const todayKey = today.toISOString().substring(0, 10)

  for (const allocation of expenseAllocations) {
    const current = expensesByLotId.get(allocation.lotId) ?? []
    current.push(allocation)
    expensesByLotId.set(allocation.lotId, current)
  }

  for (const sale of sales) {
    const current = salesByLotId.get(sale.lotId) ?? []
    current.push(sale)
    salesByLotId.set(sale.lotId, current)
  }

  return lots
    .map((lot) => {
      const lotExpenses = expensesByLotId.get(lot.id) ?? []
      const latestSaleForLot = latestCostSale(salesByLotId.get(lot.id) ?? [])
      const observedDate = latestSaleForLot?.saleDate ?? todayKey
      const daysObserved = daysBetweenDates(lot.entryDate, observedDate)
      const observedWeightKg =
        latestSaleForLot?.averageWeightKg ??
        lot.entryWeightKg + targetDailyGainKg * daysObserved
      const totalExpenses = lotExpenses.reduce(
        (total, expense) => total + expense.allocatedAmount,
        0
      )
      const totalCost = lot.initialCost + totalExpenses
      const producedArrobas = calculateProducedArrobas({
        currentWeightKg: observedWeightKg,
        entryWeightKg: lot.entryWeightKg,
        quantity: lot.initialQuantity,
      })
      const costPerProducedArroba =
        producedArrobas > 0 ? totalCost / producedArrobas : null
      const status: LotCostPerArrobaStatus =
        costPerProducedArroba === null
          ? "sem_arroba"
          : costPerProducedArroba > targetCostPerArroba
            ? "acima_meta"
            : "dentro_meta"

      return {
        costPerProducedArroba:
          costPerProducedArroba === null
            ? null
            : roundCurrency(costPerProducedArroba),
        daysObserved,
        lotId: lot.id,
        name: lot.name,
        observedWeightKg: roundDecimal(observedWeightKg, 1),
        producedArrobas: roundDecimal(producedArrobas, 1),
        status,
        targetCostPerArroba: roundCurrency(targetCostPerArroba),
        totalCost: roundCurrency(totalCost),
        weeklySeries: buildWeeklyCostSeries({
          expenses: lotExpenses,
          lot,
          observedDate,
          observedWeightKg,
          targetDailyGainKg,
        }),
      }
    })
    .sort((a, b) => {
      const aCost = a.costPerProducedArroba ?? Number.POSITIVE_INFINITY
      const bCost = b.costPerProducedArroba ?? Number.POSITIVE_INFINITY

      return bCost - aCost
    })
}

export function buildProjectedCashFlow({
  costs,
  farmId,
  lotId,
  lots,
  pricePerArroba,
  saleWeek,
  targetDailyGainKg,
  today = new Date(),
  weeks,
}: {
  costs: ProjectedCashFlowCosts
  farmId?: string
  lotId?: string
  lots: ProjectedCashFlowLotInput[]
  pricePerArroba: number
  saleWeek: number
  targetDailyGainKg: number
  today?: Date
  weeks: number
}): ProjectedCashFlowWeek[] {
  const filteredLots = lots.filter(
    (lot) =>
      lot.quantity > 0 &&
      (farmId === undefined || lot.farmId === farmId) &&
      (lotId === undefined || lot.id === lotId)
  )
  const totalQuantity = filteredLots.reduce(
    (total, lot) => total + lot.quantity,
    0
  )
  const weeklyFeed = totalQuantity * costs.feedPerHead
  const weeklyHandling = totalQuantity * costs.handlingPerHead
  const weeklyHealth = totalQuantity * costs.healthPerHead
  const weeklyOperating = totalQuantity * costs.operatingPerHead
  const totalOutflow =
    weeklyFeed + weeklyHandling + weeklyHealth + weeklyOperating
  let cumulativeBalance = 0

  return Array.from({ length: Math.max(1, weeks) }, (_, index) => {
    const week = index + 1
    const date = dateKey(addDays(today, week * 7))
    const inflow =
      week === saleWeek
        ? filteredLots.reduce((total, lot) => {
            const daysOnFeed = daysBetweenDates(lot.entryDate, date)
            const projectedWeightKg =
              lot.entryWeightKg + targetDailyGainKg * daysOnFeed
            const { netRevenue } = calculateLotSaleFinancials({
              averageWeightKg: projectedWeightKg,
              pricePerArroba,
              quantitySold: lot.quantity,
            })

            return total + netRevenue
          }, 0)
        : 0
    const net = inflow - totalOutflow
    cumulativeBalance += net

    return {
      cumulativeBalance: roundCurrency(cumulativeBalance),
      date,
      inflow: roundCurrency(inflow),
      lotCount: filteredLots.length,
      net: roundCurrency(net),
      outflowFeed: roundCurrency(weeklyFeed),
      outflowHandling: roundCurrency(weeklyHandling),
      outflowHealth: roundCurrency(weeklyHealth),
      outflowOperating: roundCurrency(weeklyOperating),
      totalOutflow: roundCurrency(totalOutflow),
      week,
    }
    })
}

export function simulateFeedingSaleScenario(
  input: FeedingSaleScenarioInput
): FeedingSaleScenarioResult {
  const finalWeightKg =
    input.initialWeightKg + input.targetDailyGainKg * input.daysOnFeed
  const purchaseCost =
    input.quantity * input.initialWeightKg * input.purchasePricePerKg
  const operatingCost =
    input.quantity * input.weeklyCostPerHead * (input.daysOnFeed / 7)
  const totalCost = purchaseCost + operatingCost
  const saleFinancials = calculateLotSaleFinancials({
    averageWeightKg: finalWeightKg,
    pricePerArroba: input.salePricePerArroba,
    quantitySold: input.quantity,
  })
  const profit = saleFinancials.netRevenue - totalCost
  const marginPercent =
    saleFinancials.netRevenue > 0 ? profit / saleFinancials.netRevenue : null
  const breakEvenPricePerArroba = calculateBreakEvenPricePerArroba({
    averageWeightKg: finalWeightKg,
    quantitySold: input.quantity,
    totalCost,
  })

  return {
    breakEvenPricePerArroba:
      breakEvenPricePerArroba === null
        ? null
        : roundCurrency(breakEvenPricePerArroba),
    finalWeightKg: roundDecimal(finalWeightKg, 1),
    grossRevenue: roundCurrency(saleFinancials.grossRevenue),
    marginPercent,
    netRevenue: roundCurrency(saleFinancials.netRevenue),
    operatingCost: roundCurrency(operatingCost),
    profit: roundCurrency(profit),
    purchaseCost: roundCurrency(purchaseCost),
    totalCost: roundCurrency(totalCost),
  }
}

export function buildFeedingSaleSensitivity({
  dailyGainSteps = 5,
  input,
  priceSteps = 5,
}: {
  dailyGainSteps?: number
  input: FeedingSaleScenarioInput
  priceSteps?: number
}): FeedingSaleSensitivityCell[] {
  const cells: FeedingSaleSensitivityCell[] = []
  const gainRange = input.targetDailyGainKg * 0.4
  const priceRange = input.salePricePerArroba * 0.4
  const minGain = Math.max(0, input.targetDailyGainKg - gainRange / 2)
  const minPrice = Math.max(0, input.salePricePerArroba - priceRange / 2)

  for (let gainIndex = 0; gainIndex < dailyGainSteps; gainIndex += 1) {
    for (let priceIndex = 0; priceIndex < priceSteps; priceIndex += 1) {
      const dailyGainKg =
        minGain +
        (dailyGainSteps === 1
          ? 0
          : (gainRange * gainIndex) / (dailyGainSteps - 1))
      const salePricePerArroba =
        minPrice +
        (priceSteps === 1
          ? 0
          : (priceRange * priceIndex) / (priceSteps - 1))
      const result = simulateFeedingSaleScenario({
        ...input,
        salePricePerArroba,
        targetDailyGainKg: dailyGainKg,
      })

      cells.push({
        dailyGainKg: roundDecimal(dailyGainKg),
        profit: result.profit,
        salePricePerArroba: roundCurrency(salePricePerArroba),
      })
    }
  }

  return cells
}

function highestSeverity(alerts: LotRiskAlert[]): LotRiskSeverity {
  if (alerts.some((alert) => alert.severity === "vermelho")) {
    return "vermelho"
  }

  if (alerts.some((alert) => alert.severity === "amarelo")) {
    return "amarelo"
  }

  return "verde"
}

export function buildLotRiskSummaries({
  lots,
  thresholds,
}: {
  lots: LotRiskInput[]
  thresholds: LotRiskThresholds
}): LotRiskSummary[] {
  return lots
    .map((lot) => {
      const alerts: LotRiskAlert[] = []
      const mortalityPercent =
        lot.initialQuantity > 0 ? lot.totalLosses / lot.initialQuantity : 0

      if (lot.projectedMargin < 0) {
        alerts.push({
          category: "financeiro",
          message: "Margem projetada negativa.",
          metric: "Margem",
          severity: "vermelho",
        })
      } else if (
        lot.marginPercent !== null &&
        lot.marginPercent < thresholds.marginWarningPercent
      ) {
        alerts.push({
          category: "financeiro",
          message: "Margem abaixo do limite de seguranca.",
          metric: "Margem",
          severity: "amarelo",
        })
      }

      if (
        lot.costPerProducedArroba !== null &&
        lot.costPerProducedArroba > lot.targetCostPerArroba * 1.15
      ) {
        alerts.push({
          category: "financeiro",
          message: "Custo por arroba acima da meta em mais de 15%.",
          metric: "Custo/@",
          severity: "vermelho",
        })
      } else if (
        lot.costPerProducedArroba !== null &&
        lot.costPerProducedArroba > lot.targetCostPerArroba
      ) {
        alerts.push({
          category: "financeiro",
          message: "Custo por arroba acima da meta.",
          metric: "Custo/@",
          severity: "amarelo",
        })
      }

      if (mortalityPercent >= thresholds.mortalityRedPercent) {
        alerts.push({
          category: "zootecnico",
          message: "Mortalidade/perdas acima do limite critico.",
          metric: "Baixas",
          severity: "vermelho",
        })
      } else if (mortalityPercent >= thresholds.mortalityYellowPercent) {
        alerts.push({
          category: "zootecnico",
          message: "Mortalidade/perdas acima do limite de atencao.",
          metric: "Baixas",
          severity: "amarelo",
        })
      }

      if (
        lot.actualDailyGainKg !== null &&
        lot.actualDailyGainKg < lot.targetDailyGainKg * 0.85
      ) {
        alerts.push({
          category: "zootecnico",
          message: "GMD muito abaixo da meta.",
          metric: "GMD",
          severity: "vermelho",
        })
      } else if (
        lot.actualDailyGainKg !== null &&
        lot.actualDailyGainKg < lot.targetDailyGainKg * 0.95
      ) {
        alerts.push({
          category: "zootecnico",
          message: "GMD abaixo da meta.",
          metric: "GMD",
          severity: "amarelo",
        })
      }

      return {
        alerts,
        lotId: lot.lotId,
        mortalityPercent: roundDecimal(mortalityPercent, 4),
        name: lot.name,
        severity: highestSeverity(alerts),
      }
    })
    .sort((a, b) => {
      const order: Record<LotRiskSeverity, number> = {
        vermelho: 0,
        amarelo: 1,
        verde: 2,
      }

      return order[a.severity] - order[b.severity]
    })
}

function rankBy<T>({
  getValue,
  rows,
  sort,
}: {
  getValue: (row: T) => number | null
  rows: T[]
  sort: "asc" | "desc"
}): Map<T, number> {
  const sorted = [...rows].sort((a, b) => {
    const aValue = getValue(a)
    const bValue = getValue(b)

    if (aValue === null && bValue === null) return 0
    if (aValue === null) return 1
    if (bValue === null) return -1

    return sort === "asc" ? aValue - bValue : bValue - aValue
  })

  return new Map(sorted.map((row, index) => [row, index + 1]))
}

export function buildLotBenchmarkRows({
  costs,
  gmds,
  lots,
  margins,
}: {
  costs: LotCostPerArrobaSummary[]
  gmds: LotGmdSummary[]
  lots: LotBenchmarkLotInput[]
  margins: LotMarginSummary[]
}): LotBenchmarkRow[] {
  const rowsWithoutRank = lots.map((lot) => {
    const margin = margins.find((item) => item.lotId === lot.id)
    const cost = costs.find((item) => item.lotId === lot.id)
    const gmd = gmds.find((item) => item.lotId === lot.id)

    return {
      costPerProducedArroba: cost?.costPerProducedArroba ?? null,
      cycleStatus: lot.currentQuantity > 0 ? "atual" : "historico",
      entryDate: lot.entryDate,
      farmId: lot.farmId,
      farmName: lot.farmName ?? "Sem fazenda",
      gmdKgPerDay: gmd?.actualDailyGainKg ?? null,
      lotId: lot.id,
      margin: margin?.projectedMargin ?? 0,
      name: lot.name,
      season: lot.entryDate.substring(0, 4),
    } satisfies Omit<
      LotBenchmarkRow,
      "rankCost" | "rankGmd" | "rankMargin"
    >
  })
  const marginRanks = rankBy({
    getValue: (row) => row.margin,
    rows: rowsWithoutRank,
    sort: "desc",
  })
  const costRanks = rankBy({
    getValue: (row) => row.costPerProducedArroba,
    rows: rowsWithoutRank,
    sort: "asc",
  })
  const gmdRanks = rankBy({
    getValue: (row) => row.gmdKgPerDay,
    rows: rowsWithoutRank,
    sort: "desc",
  })

  return rowsWithoutRank
    .map((row) => ({
      ...row,
      rankCost: costRanks.get(row) ?? rowsWithoutRank.length,
      rankGmd: gmdRanks.get(row) ?? rowsWithoutRank.length,
      rankMargin: marginRanks.get(row) ?? rowsWithoutRank.length,
    }))
    .sort((a, b) => a.rankMargin - b.rankMargin)
}
