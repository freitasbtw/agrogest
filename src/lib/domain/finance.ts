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

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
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
