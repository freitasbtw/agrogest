import { ReceiptTextIcon } from "lucide-react"

import { ExpensesManager } from "@/components/expenses/expenses-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAnimalBreeds,
  getAnimalLots,
  getExpenseData,
} from "@/lib/data/agro"

export default async function ExpensesPage() {
  const [expensesResult, lotsResult, breedsResult] = await Promise.all([
    getExpenseData(),
    getAnimalLots(),
    getAnimalBreeds(),
  ])
  const errors = [
    expensesResult.error,
    lotsResult.error,
    breedsResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Consolide custo inicial, despesas por lote e custo atualizado por animal."
        icon={ReceiptTextIcon}
        stats={[{ value: expensesResult.data.expenses.length, label: "despesas" }]}
        title="Financeiro"
      />
      {error && <SetupNotice message={error} />}
      <ExpensesManager
        breeds={breedsResult.data}
        initialAllocations={expensesResult.data.allocations}
        initialExpenses={expensesResult.data.expenses}
        lots={lotsResult.data}
      />
    </div>
  )
}
