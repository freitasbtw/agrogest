import { SalesManager } from "@/components/sales/sales-manager"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAnimalLots,
  getExpenseData,
  getLotSales,
  getSalePriceReferences,
} from "@/lib/data/agro"

export default async function SalesPage() {
  const [salesResult, lotsResult, expensesResult, referencesResult] =
    await Promise.all([
      getLotSales(),
      getAnimalLots(),
      getExpenseData(),
      getSalePriceReferences(),
    ])
  const errors = [
    salesResult.error,
    lotsResult.error,
    expensesResult.error,
    referencesResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-normal">
          Vendas de lotes
        </h1>
        <p className="text-sm text-muted-foreground">
          Receita por arroba, Funrural, descontos e resultado liquido por lote.
        </p>
      </div>
      {error && <SetupNotice message={error} />}
      <SalesManager
        allocations={expensesResult.data.allocations}
        initialPriceReferences={referencesResult.data}
        initialSales={salesResult.data}
        lots={lotsResult.data}
      />
    </div>
  )
}
