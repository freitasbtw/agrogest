import {
  getAllAnimals,
  getAnimalBreeds,
  getAnimalLots,
  getExpenseData,
  getFarms,
  getLossesData,
  getLotSales,
  getSalePriceReferences,
  type AgroDataResult,
} from "@/lib/data/agro"
import {
  filterAnimalsByFarm,
  filterExpenseDataByFarm,
  filterFarmsByView,
  filterLossesDataByFarm,
  filterLotsByFarm,
  filterSalesByFarm,
  resolveFarmViewId,
} from "@/lib/data/farm-view"
import { buildManagementMetrics } from "@/lib/domain/management"
import type {
  Animal,
  AnimalBreed,
  AnimalLoss,
  AnimalLot,
  AnimalLotLoss,
  Expense,
  ExpenseAllocation,
  Farm,
  LotSale,
  SalePriceReference,
} from "@/lib/supabase/database.types"

export type ManagementData = {
  allocations: ExpenseAllocation[]
  animalLosses: AnimalLoss[]
  animals: Animal[]
  breeds: AnimalBreed[]
  expenses: Expense[]
  farms: Farm[]
  lotLosses: AnimalLotLoss[]
  lots: AnimalLot[]
  metrics: ReturnType<typeof buildManagementMetrics>
  priceReferences: SalePriceReference[]
  sales: LotSale[]
  selectedFarmId: string | null
}

const emptyManagementData: ManagementData = {
  allocations: [],
  animalLosses: [],
  animals: [],
  breeds: [],
  expenses: [],
  farms: [],
  lotLosses: [],
  lots: [],
  metrics: {
    activeHeads: 0,
    activeLots: 0,
    expensesTotal: 0,
    lossesCount: 0,
    realizedResult: 0,
    salesCount: 0,
  },
  priceReferences: [],
  sales: [],
  selectedFarmId: null,
}

export async function getManagementData({
  farmId,
}: {
  farmId?: string | null
} = {}): Promise<AgroDataResult<ManagementData>> {
  const [
    animalsResult,
    lotsResult,
    breedsResult,
    expensesResult,
    lossesResult,
    salesResult,
    referencesResult,
    farmsResult,
  ] = await Promise.all([
    getAllAnimals(),
    getAnimalLots(),
    getAnimalBreeds(),
    getExpenseData(),
    getLossesData(),
    getLotSales(),
    getSalePriceReferences(),
    getFarms(),
  ])

  const errors = [
    animalsResult.error,
    lotsResult.error,
    breedsResult.error,
    expensesResult.error,
    lossesResult.error,
    salesResult.error,
    referencesResult.error,
    farmsResult.error,
  ].filter(Boolean)
  const isConfigured = [
    animalsResult,
    lotsResult,
    breedsResult,
    expensesResult,
    lossesResult,
    salesResult,
    referencesResult,
    farmsResult,
  ].every((result) => result.isConfigured)

  const selectedFarmId = resolveFarmViewId(
    { farmId: farmId ?? undefined },
    farmsResult.data
  )
  const farms = filterFarmsByView(farmsResult.data, selectedFarmId)
  const lots = filterLotsByFarm(lotsResult.data, selectedFarmId)
  const animals = filterAnimalsByFarm(
    animalsResult.data,
    lotsResult.data,
    selectedFarmId
  )
  const expenses = filterExpenseDataByFarm(
    expensesResult.data,
    lotsResult.data,
    selectedFarmId
  )
  const losses = filterLossesDataByFarm(
    lossesResult.data,
    lotsResult.data,
    animalsResult.data,
    selectedFarmId
  )
  const sales = filterSalesByFarm(
    salesResult.data,
    lotsResult.data,
    selectedFarmId
  )
  const metrics = buildManagementMetrics({
    allocations: expenses.allocations,
    animalLosses: losses.animalLosses,
    animals,
    expenses: expenses.expenses,
    lotLosses: losses.lotLosses,
    lots,
    sales,
  })

  const managementData: ManagementData = {
    allocations: expenses.allocations,
    animalLosses: losses.animalLosses,
    animals,
    breeds: breedsResult.data,
    expenses: expenses.expenses,
    farms,
    lotLosses: losses.lotLosses,
    lots,
    metrics,
    priceReferences: referencesResult.data,
    sales,
    selectedFarmId,
  }

  if (!isConfigured) {
    return {
      data: managementData,
      error:
        errors.length > 0
          ? errors.join(" ")
          : "Configure o Supabase para carregar a gestao.",
      isConfigured: false,
    }
  }

  return {
    data: managementData,
    error: errors.length > 0 ? errors.join(" ") : null,
    isConfigured: true,
  }
}

export { emptyManagementData }
