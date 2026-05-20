import { ChartNoAxesCombinedIcon } from "lucide-react"

import { LotCostPerArrobaPanel } from "@/components/analytics/lot-cost-per-arroba-panel"
import { LotBenchmarkPanel } from "@/components/analytics/lot-benchmark-panel"
import { LotGmdPanel } from "@/components/analytics/lot-gmd-panel"
import { LotMarginPanel } from "@/components/analytics/lot-margin-panel"
import { LotRiskAlertsPanel } from "@/components/analytics/lot-risk-alerts-panel"
import { ProjectedCashFlowPanel } from "@/components/analytics/projected-cash-flow-panel"
import { SaleSimulatorPanel } from "@/components/analytics/sale-simulator-panel"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { buildLotMarginSummaries } from "@/lib/domain/finance"
import {
  getAnimalLots,
  getExpenseData,
  getFarms,
  getLossesData,
  getLotSales,
  getSalePriceReferences,
} from "@/lib/data/agro"
import {
  filterExpenseDataByFarm,
  filterFarmsByView,
  filterLossesDataByFarm,
  filterLotsByFarm,
  filterSalesByFarm,
  resolveFarmViewId,
  type SearchParamsRecord,
} from "@/lib/data/farm-view"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

type AnalyticsPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

export default async function AnalyticsPage({ searchParams }: AnalyticsPageProps) {
  await requireFarmPageAccess("analytics")
  const params = await searchParams
  const [
    lotsResult,
    expensesResult,
    salesResult,
    referencesResult,
    farmsResult,
    lossesResult,
  ] = await Promise.all([
    getAnimalLots(),
    getExpenseData(),
    getLotSales(),
    getSalePriceReferences(),
    getFarms(),
    getLossesData(),
  ])
  const errors = [
    lotsResult.error,
    expensesResult.error,
    salesResult.error,
    referencesResult.error,
    farmsResult.error,
    lossesResult.error,
  ].filter(Boolean)
  const selectedFarmId = resolveFarmViewId(params, farmsResult.data)
  const farms = filterFarmsByView(farmsResult.data, selectedFarmId)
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
  const lossesData = filterLossesDataByFarm(
    lossesResult.data,
    lotsResult.data,
    [],
    selectedFarmId
  )
  const farmNameById = new Map(
    farms.map((farm) => [farm.id, farm.name])
  )
  const lotMarginLots = lots.map((lot) => ({
    ageRange: lot.age_range,
    entryWeightKg: lot.entry_weight_kg,
    id: lot.id,
    initialCost: lot.initial_cost,
    initialQuantity: lot.initial_quantity,
    name: lot.name,
    quantity: lot.quantity,
    sex: lot.sex,
    species: lot.species,
  }))
  const lotGmdLots = lots.map((lot) => ({
    entryDate: lot.entry_date,
    entryWeightKg: lot.entry_weight_kg,
    id: lot.id,
    initialQuantity: lot.initial_quantity,
    name: lot.name,
    quantity: lot.quantity,
  }))
  const lotCostLots = lots.map((lot) => ({
    entryDate: lot.entry_date,
    entryWeightKg: lot.entry_weight_kg,
    id: lot.id,
    initialCost: lot.initial_cost,
    initialQuantity: lot.initial_quantity,
    name: lot.name,
  }))
  const lotBenchmarkLots = lots.map((lot) => ({
    currentQuantity: lot.quantity,
    entryDate: lot.entry_date,
    farmId: lot.farm_id,
    farmName: lot.farm_id ? farmNameById.get(lot.farm_id) : undefined,
    id: lot.id,
    name: lot.name,
  }))
  const lotCashFlowLots = lots.map((lot) => ({
    entryDate: lot.entry_date,
    entryWeightKg: lot.entry_weight_kg,
    farmId: lot.farm_id,
    farmName: lot.farm_id ? farmNameById.get(lot.farm_id) : undefined,
    id: lot.id,
    name: lot.name,
    quantity: lot.quantity,
  }))
  const lotMarginSales = sales.map((sale) => ({
    averageWeightKg: sale.average_weight_kg,
    disclassificationDiscount: sale.disclassification_discount,
    lotId: sale.lot_id,
    pricePerArroba: sale.price_per_arroba,
    quantitySold: sale.quantity_sold,
    saleDate: sale.sale_date,
  }))
  const lotGmdSales = sales.map((sale) => ({
    averageWeightKg: sale.average_weight_kg,
    liveWeightKg: sale.average_live_weight_kg,
    lotId: sale.lot_id,
    quantitySold: sale.quantity_sold,
    saleDate: sale.sale_date,
  }))
  const lotCostSales = sales.map((sale) => ({
    averageWeightKg: sale.average_weight_kg,
    lotId: sale.lot_id,
    saleDate: sale.sale_date,
  }))
  const expenseDateById = new Map(
    expenseData.expenses.map((expense) => [
      expense.id,
      expense.expense_date,
    ])
  )
  const lotCostExpenseAllocations = expenseData.allocations.map(
    (allocation) => ({
      allocatedAmount: allocation.allocated_amount,
      expenseDate:
        expenseDateById.get(allocation.expense_id) ??
        allocation.created_at.substring(0, 10),
      lotId: allocation.lot_id,
    })
  )
  const lossInputs = [
    ...lossesData.lotLosses.map((loss) => ({
      lotId: loss.lot_id,
      quantity: loss.quantity,
    })),
    ...lossesData.animalLosses.map((loss) => ({
      lotId: loss.lot_id,
      quantity: 1,
    })),
  ]
  const lotMargins = buildLotMarginSummaries({
    expenseAllocations: expenseData.allocations.map((allocation) => ({
      allocatedAmount: allocation.allocated_amount,
      lotId: allocation.lot_id,
    })),
    lots: lotMarginLots,
    references: referencesResult.data.map((reference) => ({
      ageRange: reference.age_range,
      pricePerArroba: reference.price_per_arroba,
      saleMonth: reference.sale_month,
      sex: reference.sex,
      species: reference.species,
    })),
    sales: lotMarginSales,
  })
  const consolidatedMargin = lotMargins.reduce(
    (total, summary) => total + summary.projectedMargin,
    0
  )
  const riskCount = lotMargins.filter((summary) => summary.status === "prejuizo")
    .length

  const triggerClass =
    "data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm"

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        description="Acompanhe margem, receita esperada e custo acumulado por lote."
        icon={ChartNoAxesCombinedIcon}
        stats={[
          { label: "lotes", value: lotMargins.length },
          { label: "em risco", value: riskCount },
          { label: "margem", value: formatCurrency(consolidatedMargin) },
        ]}
        title="Inteligencia de Lotes"
      />
      {errors.length > 0 && <SetupNotice message={errors.join(" ")} />}
      <Tabs defaultValue="margem">
        <div className="overflow-x-auto">
          <TabsList className="w-max bg-primary/[0.06] p-[3px]">
            <TabsTrigger className={triggerClass} value="margem">Margem</TabsTrigger>
            <TabsTrigger className={triggerClass} value="gmd">GMD</TabsTrigger>
            <TabsTrigger className={triggerClass} value="custo">Custo/@</TabsTrigger>
            <TabsTrigger className={triggerClass} value="riscos">Riscos</TabsTrigger>
            <TabsTrigger className={triggerClass} value="benchmark">Benchmark</TabsTrigger>
            <TabsTrigger className={triggerClass} value="fluxo">Fluxo</TabsTrigger>
            <TabsTrigger className={triggerClass} value="simulador">Simulador</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="margem" className="mt-4">
          <LotMarginPanel summaries={lotMargins} />
        </TabsContent>
        <TabsContent value="gmd" className="mt-4">
          <LotGmdPanel lots={lotGmdLots} sales={lotGmdSales} />
        </TabsContent>
        <TabsContent value="custo" className="mt-4">
          <LotCostPerArrobaPanel
            expenseAllocations={lotCostExpenseAllocations}
            lots={lotCostLots}
            sales={lotCostSales}
          />
        </TabsContent>
        <TabsContent value="riscos" className="mt-4">
          <LotRiskAlertsPanel
            costExpenseAllocations={lotCostExpenseAllocations}
            costLots={lotCostLots}
            costSales={lotCostSales}
            gmdLots={lotGmdLots}
            gmdSales={lotGmdSales}
            losses={lossInputs}
            margins={lotMargins}
          />
        </TabsContent>
        <TabsContent value="benchmark" className="mt-4">
          <LotBenchmarkPanel
            benchmarkLots={lotBenchmarkLots}
            costExpenseAllocations={lotCostExpenseAllocations}
            costLots={lotCostLots}
            costSales={lotCostSales}
            gmdLots={lotGmdLots}
            gmdSales={lotGmdSales}
            margins={lotMargins}
          />
        </TabsContent>
        <TabsContent value="fluxo" className="mt-4">
          <ProjectedCashFlowPanel lots={lotCashFlowLots} />
        </TabsContent>
        <TabsContent value="simulador" className="mt-4">
          <SaleSimulatorPanel />
        </TabsContent>
      </Tabs>
    </div>
  )
}
