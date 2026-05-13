import { funruralRates } from "@/lib/schemas/agro"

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

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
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
