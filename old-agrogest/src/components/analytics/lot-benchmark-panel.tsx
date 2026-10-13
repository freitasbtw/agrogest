"use client"

import { useState } from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { Badge } from "@/components/ui/badge"
import {
  GmdTargetField,
  useGmdProjectionTarget,
} from "@/components/analytics/gmd-target-field"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  buildLotBenchmarkRows,
  buildLotCostPerArrobaSummaries,
  buildLotGmdSummaries,
  type LotBenchmarkLotInput,
  type LotBenchmarkRow,
  type LotCostPerArrobaExpenseInput,
  type LotCostPerArrobaLotInput,
  type LotCostPerArrobaSaleInput,
  type LotGmdLotInput,
  type LotGmdSaleInput,
  type LotMarginSummary,
} from "@/lib/domain/finance"

type RankingMetric = "cost" | "gmd" | "margin"

type LotBenchmarkPanelProps = {
  benchmarkLots: LotBenchmarkLotInput[]
  costExpenseAllocations: LotCostPerArrobaExpenseInput[]
  costLots: LotCostPerArrobaLotInput[]
  costSales: LotCostPerArrobaSaleInput[]
  gmdLots: LotGmdLotInput[]
  gmdSales: LotGmdSaleInput[]
  margins: LotMarginSummary[]
}

const chartConfig = {
  value: { theme: { light: "#0c502f", dark: "#5ec27e" }, label: "Valor" },
} satisfies ChartConfig

const metricLabels: Record<RankingMetric, string> = {
  cost: "Custo/@",
  gmd: "GMD",
  margin: "Margem",
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function formatNumber(value: number | null): string {
  if (value === null) return "-"

  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)
}

function metricValue(row: LotBenchmarkRow, metric: RankingMetric): number | null {
  if (metric === "cost") return row.costPerProducedArroba
  if (metric === "gmd") return row.gmdKgPerDay
  return row.margin
}

function metricRank(row: LotBenchmarkRow, metric: RankingMetric): number {
  if (metric === "cost") return row.rankCost
  if (metric === "gmd") return row.rankGmd
  return row.rankMargin
}

function sortedRows(rows: LotBenchmarkRow[], metric: RankingMetric) {
  return [...rows].sort((a, b) => {
    const aValue = metricValue(a, metric)
    const bValue = metricValue(b, metric)

    if (aValue === null && bValue === null) return 0
    if (aValue === null) return 1
    if (bValue === null) return -1

    return metric === "cost" ? aValue - bValue : bValue - aValue
  })
}

export function LotBenchmarkPanel({
  benchmarkLots,
  costExpenseAllocations,
  costLots,
  costSales,
  gmdLots,
  gmdSales,
  margins,
}: LotBenchmarkPanelProps) {
  const [selectedFarmId, setSelectedFarmId] = useState("all")
  const [selectedSeason, setSelectedSeason] = useState("all")
  const [periodDays, setPeriodDays] = useState("all")
  const [rankingMetric, setRankingMetric] = useState<RankingMetric>("margin")
  const {
    isUsingDefaultGmd,
    resetDefaultGmd,
    setCustomTargetDailyGainKg,
    targetDailyGainKg,
  } = useGmdProjectionTarget()
  const costSummaries = buildLotCostPerArrobaSummaries({
    expenseAllocations: costExpenseAllocations,
    lots: costLots,
    sales: costSales,
    targetCostPerArroba: 300,
    targetDailyGainKg,
  })
  const gmdSummaries = buildLotGmdSummaries({
    lots: gmdLots,
    sales: gmdSales,
    targetDailyGainKg,
  })
  const rows = buildLotBenchmarkRows({
    costs: costSummaries,
    gmds: gmdSummaries,
    lots: benchmarkLots,
    margins,
  })
  const seasons = Array.from(new Set(rows.map((row) => row.season))).sort(
    (a, b) => b.localeCompare(a)
  )
  const farms = Array.from(
    new Map(
      rows
        .filter((row) => row.farmId)
        .map((row) => [row.farmId ?? "", row.farmName])
    ).entries()
  )
  const filteredRows = rows.filter((row) => {
    if (selectedFarmId !== "all" && row.farmId !== selectedFarmId) return false
    if (selectedSeason !== "all" && row.season !== selectedSeason) return false

    if (periodDays !== "all") {
      const start = new Date()
      start.setDate(start.getDate() - Number(periodDays))

      return new Date(`${row.entryDate}T00:00:00`) >= start
    }

    return true
  })
  const rankedRows = sortedRows(filteredRows, rankingMetric)
  const chartData = rankedRows.slice(0, 8).map((row) => ({
    name: row.name,
    value: metricValue(row, rankingMetric) ?? 0,
  }))
  const bestRow = rankedRows[0]
  const worstRow = rankedRows[rankedRows.length - 1]

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="font-heading text-lg font-semibold">
          Comparativo entre lotes e safras
        </h2>
        <p className="text-sm text-muted-foreground">
          Ranking por margem, custo por arroba e GMD para comparar lote atual e
          historico.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-5">
        <div>
          <label className="text-sm font-medium" htmlFor="bench-metric">
            Ranking
          </label>
          <select
            className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            id="bench-metric"
            onChange={(event) =>
              setRankingMetric(event.target.value as RankingMetric)
            }
            value={rankingMetric}
          >
            <option value="margin">Margem</option>
            <option value="cost">Custo/@</option>
            <option value="gmd">GMD</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="bench-farm">
            Fazenda
          </label>
          <select
            className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            id="bench-farm"
            onChange={(event) => setSelectedFarmId(event.target.value)}
            value={selectedFarmId}
          >
            <option value="all">Todas</option>
            {farms.map(([farmId, farmName]) => (
              <option key={farmId} value={farmId}>
                {farmName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="bench-season">
            Safra
          </label>
          <select
            className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            id="bench-season"
            onChange={(event) => setSelectedSeason(event.target.value)}
            value={selectedSeason}
          >
            <option value="all">Todas</option>
            {seasons.map((season) => (
              <option key={season} value={season}>
                {season}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="bench-period">
            Periodo
          </label>
          <select
            className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            id="bench-period"
            onChange={(event) => setPeriodDays(event.target.value)}
            value={periodDays}
          >
            <option value="all">Todo historico</option>
            <option value="30">Ultimos 30 dias</option>
            <option value="90">Ultimos 90 dias</option>
            <option value="180">Ultimos 180 dias</option>
          </select>
        </div>
        <GmdTargetField
          id="bench-gmd"
          isUsingDefault={isUsingDefaultGmd}
          label="GMD projetado"
          onReset={resetDefaultGmd}
          onValueChange={setCustomTargetDailyGainKg}
          value={targetDailyGainKg}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Melhor lote</CardDescription>
            <CardTitle className="text-xl">
              {bestRow ? bestRow.name : "-"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pior lote</CardDescription>
            <CardTitle className="text-xl">
              {worstRow ? worstRow.name : "-"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Lotes comparados</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {filteredRows.length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ranking por {metricLabels[rankingMetric]}</CardTitle>
          <CardDescription>
            A barra usa o indicador selecionado nos filtros.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length ? (
            <ChartContainer
              className="h-[300px] w-full"
              config={chartConfig}
              initialDimension={{ height: 300, width: 900 }}
            >
              <BarChart accessibilityLayer data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  axisLine={false}
                  dataKey="name"
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  axisLine={false}
                  tickFormatter={(value) =>
                    rankingMetric === "gmd"
                      ? `${value} kg`
                      : formatCurrency(value)
                  }
                  tickLine={false}
                  width={88}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="value"
                  fill="var(--color-value)"
                  name={metricLabels[rankingMetric]}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          ) : (
            <div className="flex min-h-40 items-center justify-center rounded-lg border bg-muted/20 text-sm text-muted-foreground">
              Dados insuficientes para o recorte selecionado.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ranking consolidado</CardTitle>
          <CardDescription>
            P1 e o melhor desempenho de cada indicador no recorte.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Safra</TableHead>
                <TableHead className="text-right">Margem</TableHead>
                <TableHead className="text-right">Custo/@</TableHead>
                <TableHead className="text-right">GMD</TableHead>
                <TableHead>Ranks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rankedRows.length ? (
                rankedRows.map((row) => (
                  <TableRow key={row.lotId}>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell>
                      <Badge variant={row.cycleStatus === "atual" ? "secondary" : "outline"}>
                        {row.cycleStatus === "atual" ? "Atual" : "Historico"}
                      </Badge>
                    </TableCell>
                    <TableCell>{row.season}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(row.margin)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.costPerProducedArroba === null
                        ? "-"
                        : formatCurrency(row.costPerProducedArroba)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.gmdKgPerDay === null
                        ? "-"
                        : `${formatNumber(row.gmdKgPerDay)} kg/dia`}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="secondary">M {row.rankMargin}</Badge>
                        <Badge variant="secondary">C {row.rankCost}</Badge>
                        <Badge variant="secondary">G {row.rankGmd}</Badge>
                        {metricRank(row, rankingMetric) === 1 && (
                          <Badge>Melhor</Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    className="h-24 text-center text-muted-foreground"
                    colSpan={7}
                  >
                    Dados insuficientes para o recorte selecionado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  )
}
