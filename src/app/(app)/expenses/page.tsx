import { ReceiptTextIcon } from "lucide-react"

import { ExpensesManager } from "@/components/expenses/expenses-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAllAnimals,
  getAnimalBreeds,
  getAnimalLots,
  getExpenseData,
} from "@/lib/data/agro"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

export default async function ExpensesPage() {
  const accessProfile = await requireFarmPageAccess("expenses")
  const [expensesResult, lotsResult, breedsResult, animalsResult] = await Promise.all([
    getExpenseData(),
    getAnimalLots(),
    getAnimalBreeds(),
    getAllAnimals(),
  ])
  const errors = [
    expensesResult.error,
    lotsResult.error,
    breedsResult.error,
    animalsResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Consolide custo inicial, despesas por lote e custo atualizado por animal."
        icon={ReceiptTextIcon}
        stats={[{ value: expensesResult.data.expenses.length, label: "despesas" }]}
        title="Despesas"
      />
      {error && <SetupNotice message={error} />}
      <ExpensesManager
        animals={animalsResult.data}
        breeds={breedsResult.data}
        canWrite={accessProfile.canWrite("expenses")}
        initialAllocations={expensesResult.data.allocations}
        initialExpenses={expensesResult.data.expenses}
        lots={lotsResult.data}
      />
    </div>
  )
}
