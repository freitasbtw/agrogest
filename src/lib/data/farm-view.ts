import type {
  Animal,
  AnimalLot,
  AnimalLotLoss,
  Farm,
  LotSale,
} from "@/lib/supabase/database.types"

export type SearchParamsRecord = Record<string, string | string[] | undefined>

export function getSingleSearchParam(
  params: SearchParamsRecord,
  key: string
): string | undefined {
  const value = params[key]

  return Array.isArray(value) ? value[0] : value
}

export function resolveFarmViewId(
  params: SearchParamsRecord,
  farms: Pick<Farm, "id">[]
): string | null {
  const farmId = getSingleSearchParam(params, "farmId")

  if (!farmId) return null

  return farms.some((farm) => farm.id === farmId) ? farmId : null
}

export function filterFarmsByView<T extends Pick<Farm, "id">>(
  farms: T[],
  farmId: string | null
): T[] {
  if (!farmId) return farms

  return farms.filter((farm) => farm.id === farmId)
}

export function filterLotsByFarm<T extends Pick<AnimalLot, "farm_id">>(
  lots: T[],
  farmId: string | null
): T[] {
  if (!farmId) return lots

  return lots.filter((lot) => lot.farm_id === farmId)
}

export function filterAnimalsByFarm<T extends Pick<Animal, "farm_id" | "lot_id">>(
  animals: T[],
  lots: Pick<AnimalLot, "farm_id" | "id">[],
  farmId: string | null
): T[] {
  if (!farmId) return animals

  const lotFarmById = new Map(lots.map((lot) => [lot.id, lot.farm_id]))

  return animals.filter(
    (animal) =>
      animal.farm_id === farmId ||
      (animal.lot_id !== null && lotFarmById.get(animal.lot_id) === farmId)
  )
}

export function filterExpenseDataByFarm<
  TAllocation extends { expense_id: string; lot_id: string },
  TExpense extends { id: string },
>(
  data: { allocations: TAllocation[]; expenses: TExpense[] },
  lots: Pick<AnimalLot, "farm_id" | "id">[],
  farmId: string | null
): { allocations: TAllocation[]; expenses: TExpense[] } {
  if (!farmId) return data

  const lotIds = new Set(
    lots.filter((lot) => lot.farm_id === farmId).map((lot) => lot.id)
  )
  const allocations = data.allocations.filter((allocation) =>
    lotIds.has(allocation.lot_id)
  )
  const expenseIds = new Set(
    allocations.map((allocation) => allocation.expense_id)
  )

  return {
    allocations,
    expenses: data.expenses.filter((expense) => expenseIds.has(expense.id)),
  }
}

export function filterSalesByFarm<T extends Pick<LotSale, "lot_id">>(
  sales: T[],
  lots: Pick<AnimalLot, "farm_id" | "id">[],
  farmId: string | null
): T[] {
  if (!farmId) return sales

  const lotIds = new Set(
    lots.filter((lot) => lot.farm_id === farmId).map((lot) => lot.id)
  )

  return sales.filter((sale) => lotIds.has(sale.lot_id))
}

export function filterLossesDataByFarm<
  TAnimalLoss extends { animal_id?: string | null; lot_id: string | null },
  TLotLoss extends Pick<AnimalLotLoss, "lot_id">,
>(
  data: { animalLosses: TAnimalLoss[]; lotLosses: TLotLoss[] },
  lots: Pick<AnimalLot, "farm_id" | "id">[],
  animals: Pick<Animal, "farm_id" | "id" | "lot_id">[],
  farmId: string | null
): { animalLosses: TAnimalLoss[]; lotLosses: TLotLoss[] } {
  if (!farmId) return data

  const lotIds = new Set(
    lots.filter((lot) => lot.farm_id === farmId).map((lot) => lot.id)
  )
  const animalIds = new Set(
    filterAnimalsByFarm(animals, lots, farmId).map((animal) => animal.id)
  )

  return {
    animalLosses: data.animalLosses.filter(
      (loss) =>
        (loss.lot_id !== null && lotIds.has(loss.lot_id)) ||
        (loss.animal_id != null && animalIds.has(loss.animal_id))
    ),
    lotLosses: data.lotLosses.filter((loss) => lotIds.has(loss.lot_id)),
  }
}
