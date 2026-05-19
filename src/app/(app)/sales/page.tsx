import { HandshakeIcon } from "lucide-react"

import { SalesManager } from "@/components/sales/sales-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAnimalLots,
  getExpenseData,
  getLotSales,
  getSalePriceReferences,
  getSoldAnimals,
} from "@/lib/data/agro"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

export default async function SalesPage() {
  const accessProfile = await requireFarmPageAccess("sales")
  const [
    salesResult,
    lotsResult,
    expensesResult,
    referencesResult,
    soldAnimalsResult,
  ] =
    await Promise.all([
      getLotSales(),
      getAnimalLots(),
      getExpenseData(),
      getSalePriceReferences(),
      getSoldAnimals(),
    ])
  const errors = [
    salesResult.error,
    lotsResult.error,
    expensesResult.error,
    referencesResult.error,
    soldAnimalsResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Gerencie preco minimo por arroba, Funrural, descontos e resultado liquido por lote."
        icon={HandshakeIcon}
        title="Vendas de Lotes"
      />
      {error && <SetupNotice message={error} />}
      <SalesManager
        allocations={expensesResult.data.allocations}
        canWrite={accessProfile.canWrite("sales")}
        initialPriceReferences={referencesResult.data}
        initialSales={salesResult.data}
        initialSoldAnimals={soldAnimalsResult.data}
        lots={lotsResult.data}
      />
    </div>
  )
}
