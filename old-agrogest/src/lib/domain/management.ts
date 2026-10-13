import {
  calculateLotSaleFinancials,
  type LotSaleFinancials,
} from "@/lib/domain/finance"

export type ManagementAnimalInput = {
  farm_id: string | null
  id: string
  initial_cost: number
  is_active: boolean
  lot_id: string | null
}

export type ManagementLotInput = {
  farm_id: string | null
  id: string
  initial_cost: number
  initial_quantity: number
  name: string
  quantity: number
}

export type ManagementExpenseInput = {
  amount: number
  id: string
}

export type ManagementExpenseAllocationInput = {
  allocated_amount: number
  expense_id: string
  lot_id: string
}

export type ManagementSaleInput = {
  average_weight_kg: number
  disclassification_discount: number
  id: string
  lot_id: string
  price_per_arroba: number
  quantity_sold: number
}

export type ManagementAnimalLossInput = {
  animal_id?: string | null
  id: string
  lot_id: string | null
}

export type ManagementLotLossInput = {
  id: string
  lot_id: string
  quantity: number
}

export type ManagementMetrics = {
  activeHeads: number
  activeLots: number
  expensesTotal: number
  lossesCount: number
  salesCount: number
  realizedResult: number
}

export type ManagementLotRow = {
  activeAnimalCount: number
  allocatedExpenses: number
  initialCost: number
  initialQuantity: number
  lotId: string
  lossCount: number
  lossQuantity: number
  name: string
  quantity: number
  realizedResult: number
  salesCount: number
  soldCost: number
  soldQuantity: number
  totalCost: number
  totalNetRevenue: number
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}

function saleFinancials(sale: ManagementSaleInput): LotSaleFinancials {
  return calculateLotSaleFinancials({
    averageWeightKg: sale.average_weight_kg,
    disclassificationDiscount: sale.disclassification_discount,
    pricePerArroba: sale.price_per_arroba,
    quantitySold: sale.quantity_sold,
  })
}

export function buildManagementLotRows({
  allocations,
  animals,
  animalLosses,
  lotLosses,
  lots,
  sales,
}: {
  allocations: ManagementExpenseAllocationInput[]
  animals: ManagementAnimalInput[]
  animalLosses: ManagementAnimalLossInput[]
  lotLosses: ManagementLotLossInput[]
  lots: ManagementLotInput[]
  sales: ManagementSaleInput[]
}): ManagementLotRow[] {
  const activeAnimalsByLotId = new Map<string, number>()
  const allocatedExpensesByLotId = new Map<string, number>()
  const animalLossesByLotId = new Map<string, number>()
  const lotLossesByLotId = new Map<string, { count: number; quantity: number }>()
  const salesByLotId = new Map<string, ManagementSaleInput[]>()

  for (const animal of animals) {
    if (!animal.is_active || !animal.lot_id) continue
    activeAnimalsByLotId.set(
      animal.lot_id,
      (activeAnimalsByLotId.get(animal.lot_id) ?? 0) + 1
    )
  }

  for (const allocation of allocations) {
    allocatedExpensesByLotId.set(
      allocation.lot_id,
      (allocatedExpensesByLotId.get(allocation.lot_id) ?? 0) +
        allocation.allocated_amount
    )
  }

  for (const loss of animalLosses) {
    if (!loss.lot_id) continue
    animalLossesByLotId.set(
      loss.lot_id,
      (animalLossesByLotId.get(loss.lot_id) ?? 0) + 1
    )
  }

  for (const loss of lotLosses) {
    const current = lotLossesByLotId.get(loss.lot_id) ?? {
      count: 0,
      quantity: 0,
    }
    lotLossesByLotId.set(loss.lot_id, {
      count: current.count + 1,
      quantity: current.quantity + loss.quantity,
    })
  }

  for (const sale of sales) {
    const current = salesByLotId.get(sale.lot_id) ?? []
    current.push(sale)
    salesByLotId.set(sale.lot_id, current)
  }

  return lots.map((lot) => {
    const lotSales = salesByLotId.get(lot.id) ?? []
    const allocatedExpenses = allocatedExpensesByLotId.get(lot.id) ?? 0
    const totalCost = lot.initial_cost + allocatedExpenses
    const soldQuantity = lotSales.reduce(
      (total, sale) => total + sale.quantity_sold,
      0
    )
    const totalNetRevenue = lotSales.reduce(
      (total, sale) => total + saleFinancials(sale).netRevenue,
      0
    )
    const soldCost =
      (totalCost / Math.max(1, lot.initial_quantity)) *
      Math.min(lot.initial_quantity, soldQuantity)
    const lotLossSummary = lotLossesByLotId.get(lot.id) ?? {
      count: 0,
      quantity: 0,
    }
    const animalLossCount = animalLossesByLotId.get(lot.id) ?? 0

    return {
      activeAnimalCount: activeAnimalsByLotId.get(lot.id) ?? 0,
      allocatedExpenses: roundCurrency(allocatedExpenses),
      initialCost: roundCurrency(lot.initial_cost),
      initialQuantity: lot.initial_quantity,
      lotId: lot.id,
      lossCount: animalLossCount + lotLossSummary.count,
      lossQuantity: animalLossCount + lotLossSummary.quantity,
      name: lot.name,
      quantity: lot.quantity,
      realizedResult: roundCurrency(totalNetRevenue - soldCost),
      salesCount: lotSales.length,
      soldCost: roundCurrency(soldCost),
      soldQuantity,
      totalCost: roundCurrency(totalCost),
      totalNetRevenue: roundCurrency(totalNetRevenue),
    }
  })
}

export function buildManagementMetrics({
  allocations,
  animals,
  animalLosses,
  expenses,
  lotLosses,
  lots,
  sales,
}: {
  allocations: ManagementExpenseAllocationInput[]
  animals: ManagementAnimalInput[]
  animalLosses: ManagementAnimalLossInput[]
  expenses: ManagementExpenseInput[]
  lotLosses: ManagementLotLossInput[]
  lots: ManagementLotInput[]
  sales: ManagementSaleInput[]
}): ManagementMetrics {
  const rows = buildManagementLotRows({
    allocations,
    animals,
    animalLosses,
    lotLosses,
    lots,
    sales,
  })
  const standaloneActiveAnimals = animals.filter(
    (animal) => animal.is_active && animal.lot_id === null
  ).length

  return {
    activeHeads:
      lots.reduce((total, lot) => total + lot.quantity, 0) +
      standaloneActiveAnimals,
    activeLots: lots.filter((lot) => lot.quantity > 0).length,
    expensesTotal: roundCurrency(
      expenses.reduce((total, expense) => total + expense.amount, 0)
    ),
    lossesCount: animalLosses.length + lotLosses.length,
    realizedResult: roundCurrency(
      rows.reduce((total, row) => total + row.realizedResult, 0)
    ),
    salesCount: sales.length,
  }
}
