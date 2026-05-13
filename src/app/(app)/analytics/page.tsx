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
import { buildLotMarginSummaries } from "@/lib/domain/finance"
import {
  getAnimalLots,
  getExpenseData,
  getFarms,
  getLossesData,
  getLotSales,
  getSalePriceReferences,
} from "@/lib/data/agro"

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

export default async function AnalyticsPage() {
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
  const farmNameById = new Map(
    farmsResult.data.map((farm) => [farm.id, farm.name])
  )
  const lotMarginLots = lotsResult.data.map((lot) => ({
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
  const lotGmdLots = lotsResult.data.map((lot) => ({
    entryDate: lot.entry_date,
    entryWeightKg: lot.entry_weight_kg,
    id: lot.id,
    name: lot.name,
  }))
  const lotCostLots = lotsResult.data.map((lot) => ({
    entryDate: lot.entry_date,
    entryWeightKg: lot.entry_weight_kg,
    id: lot.id,
    initialCost: lot.initial_cost,
    initialQuantity: lot.initial_quantity,
    name: lot.name,
  }))
  const lotBenchmarkLots = lotsResult.data.map((lot) => ({
    currentQuantity: lot.quantity,
    entryDate: lot.entry_date,
    farmId: lot.farm_id,
    farmName: lot.farm_id ? farmNameById.get(lot.farm_id) : undefined,
    id: lot.id,
    name: lot.name,
  }))
  const lotCashFlowLots = lotsResult.data.map((lot) => ({
    entryDate: lot.entry_date,
    entryWeightKg: lot.entry_weight_kg,
    farmId: lot.farm_id,
    farmName: lot.farm_id ? farmNameById.get(lot.farm_id) : undefined,
    id: lot.id,
    name: lot.name,
    quantity: lot.quantity,
  }))
  const lotMarginSales = salesResult.data.map((sale) => ({
    averageWeightKg: sale.average_weight_kg,
    disclassificationDiscount: sale.disclassification_discount,
    lotId: sale.lot_id,
    pricePerArroba: sale.price_per_arroba,
    quantitySold: sale.quantity_sold,
    saleDate: sale.sale_date,
  }))
  const lotGmdSales = salesResult.data.map((sale) => ({
    averageWeightKg: sale.average_weight_kg,
    lotId: sale.lot_id,
    saleDate: sale.sale_date,
  }))
  const lotCostSales = salesResult.data.map((sale) => ({
    averageWeightKg: sale.average_weight_kg,
    lotId: sale.lot_id,
    saleDate: sale.sale_date,
  }))
  const expenseDateById = new Map(
    expensesResult.data.expenses.map((expense) => [
      expense.id,
      expense.expense_date,
    ])
  )
  const lotCostExpenseAllocations = expensesResult.data.allocations.map(
    (allocation) => ({
      allocatedAmount: allocation.allocated_amount,
      expenseDate:
        expenseDateById.get(allocation.expense_id) ??
        allocation.created_at.substring(0, 10),
      lotId: allocation.lot_id,
    })
  )
  const lossInputs = [
    ...lossesResult.data.lotLosses.map((loss) => ({
      lotId: loss.lot_id,
      quantity: loss.quantity,
    })),
    ...lossesResult.data.animalLosses.map((loss) => ({
      lotId: loss.lot_id,
      quantity: 1,
    })),
  ]
  const lotMargins = buildLotMarginSummaries({
    expenseAllocations: expensesResult.data.allocations.map((allocation) => ({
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

  return (
    <div className="flex flex-col gap-6">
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
      <LotMarginPanel summaries={lotMargins} />
      <LotGmdPanel lots={lotGmdLots} sales={lotGmdSales} />
      <LotCostPerArrobaPanel
        expenseAllocations={lotCostExpenseAllocations}
        lots={lotCostLots}
        sales={lotCostSales}
      />
      <LotRiskAlertsPanel
        costExpenseAllocations={lotCostExpenseAllocations}
        costLots={lotCostLots}
        costSales={lotCostSales}
        gmdLots={lotGmdLots}
        gmdSales={lotGmdSales}
        losses={lossInputs}
        margins={lotMargins}
      />
      <LotBenchmarkPanel
        benchmarkLots={lotBenchmarkLots}
        costExpenseAllocations={lotCostExpenseAllocations}
        costLots={lotCostLots}
        costSales={lotCostSales}
        gmdLots={lotGmdLots}
        gmdSales={lotGmdSales}
        margins={lotMargins}
      />
      <ProjectedCashFlowPanel lots={lotCashFlowLots} />
      <SaleSimulatorPanel />
    </div>
  )
}
