import { ExpensesManager } from "@/components/expenses/expenses-manager"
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
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-normal">
          Financeiro de lotes
        </h1>
        <p className="text-sm text-muted-foreground">
          Consolide custo inicial, despesas por lote e custo atualizado por animal.
        </p>
      </div>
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
