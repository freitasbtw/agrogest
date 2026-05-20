import { HandshakeIcon } from "lucide-react"

import { SalesManager } from "@/components/sales/sales-manager"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  getAnimalLots,
  getExpenseData,
  getFarms,
  getLotSales,
  getSalePriceReferences,
  getSoldAnimals,
} from "@/lib/data/agro"
import {
  filterAnimalsByFarm,
  filterExpenseDataByFarm,
  filterLotsByFarm,
  filterSalesByFarm,
  resolveFarmViewId,
  type SearchParamsRecord,
} from "@/lib/data/farm-view"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

type SalesPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function SalesPage({ searchParams }: SalesPageProps) {
  const accessProfile = await requireFarmPageAccess("sales")
  const params = await searchParams
  const [
    salesResult,
    lotsResult,
    expensesResult,
    referencesResult,
    soldAnimalsResult,
    farmsResult,
  ] =
    await Promise.all([
      getLotSales(),
      getAnimalLots(),
      getExpenseData(),
      getSalePriceReferences(),
      getSoldAnimals(),
      getFarms(),
    ])
  const errors = [
    salesResult.error,
    lotsResult.error,
    expensesResult.error,
    referencesResult.error,
    soldAnimalsResult.error,
    farmsResult.error,
  ].filter(Boolean)
  const error = errors.length > 0 ? errors.join(" ") : null
  const selectedFarmId = resolveFarmViewId(params, farmsResult.data)
  const lots = filterLotsByFarm(lotsResult.data, selectedFarmId)
  const expenseData = filterExpenseDataByFarm(
    expensesResult.data,
    lotsResult.data,
    selectedFarmId
  )
  const sales = filterSalesByFarm(
    salesResult.data,
    lotsResult.data,
    selectedFarmId
  )
  const soldAnimals = filterAnimalsByFarm(
    soldAnimalsResult.data,
    lotsResult.data,
    selectedFarmId
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Gerencie preco minimo por arroba, Funrural, descontos e resultado liquido por lote."
        icon={HandshakeIcon}
        title="Vendas de Lotes"
      />
      {error && <SetupNotice message={error} />}
      <SalesManager
        allocations={expenseData.allocations}
        canWrite={accessProfile.canWrite("sales")}
        initialPriceReferences={referencesResult.data}
        initialSales={sales}
        initialSoldAnimals={soldAnimals}
        key={selectedFarmId ?? "all"}
        lots={lots}
      />
    </div>
  )
}
