import { ReceiptTextIcon } from "lucide-react"

import { ExpensesManager } from "@/components/expenses/expenses-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAllAnimals,
  getAnimalBreeds,
  getAnimalLots,
  getExpenseData,
  getFarms,
} from "@/lib/data/agro"
import {
  filterAnimalsByFarm,
  filterExpenseDataByFarm,
  filterLotsByFarm,
  resolveFarmViewId,
  type SearchParamsRecord,
} from "@/lib/data/farm-view"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

type ExpensesPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function ExpensesPage({ searchParams }: ExpensesPageProps) {
  const accessProfile = await requireFarmPageAccess("expenses")
  const params = await searchParams
  const [
    expensesResult,
    lotsResult,
    breedsResult,
    animalsResult,
    farmsResult,
  ] = await Promise.all([
    getExpenseData(),
    getAnimalLots(),
    getAnimalBreeds(),
    getAllAnimals(),
    getFarms(),
  ])
  const errors = [
    expensesResult.error,
    lotsResult.error,
    breedsResult.error,
    animalsResult.error,
    farmsResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null
  const selectedFarmId = resolveFarmViewId(params, farmsResult.data)
  const lots = filterLotsByFarm(lotsResult.data, selectedFarmId)
  const animals = filterAnimalsByFarm(
    animalsResult.data,
    lotsResult.data,
    selectedFarmId
  )
  const expenseData = filterExpenseDataByFarm(
    expensesResult.data,
    lotsResult.data,
    selectedFarmId
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Consolide custo inicial, despesas por lote e custo atualizado por animal."
        icon={ReceiptTextIcon}
        stats={[{ value: expenseData.expenses.length, label: "despesas" }]}
        title="Despesas"
      />
      {error && <SetupNotice message={error} />}
      <ExpensesManager
        animals={animals}
        breeds={breedsResult.data}
        canWrite={accessProfile.canWrite("expenses")}
        initialAllocations={expenseData.allocations}
        initialExpenses={expenseData.expenses}
        key={selectedFarmId ?? "all"}
        lots={lots}
      />
    </div>
  )
}
