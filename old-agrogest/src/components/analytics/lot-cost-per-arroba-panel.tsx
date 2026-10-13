"use client"

import { useMemo, useState } from "react"
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  buildLotCostPerArrobaSummaries,
  type LotCostPerArrobaExpenseInput,
  type LotCostPerArrobaLotInput,
  type LotCostPerArrobaSaleInput,
  type LotCostPerArrobaStatus,
} from "@/lib/domain/finance"

type LotCostPerArrobaPanelProps = {
  expenseAllocations: LotCostPerArrobaExpenseInput[]
  lots: LotCostPerArrobaLotInput[]
  sales: LotCostPerArrobaSaleInput[]
}

// Tokens de gráfico do tema (claro/escuro) para legibilidade em ambos os modos.
const lineColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
]

const statusLabels: Record<LotCostPerArrobaStatus, string> = {
  acima_meta: "Acima da meta",
  dentro_meta: "Dentro da meta",
  sem_arroba: "Sem arrobas",
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function formatCurrencyCompact(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    notation: "compact",
    style: "currency",
  }).format(value)
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
  }).format(value)
}

function formatWeekLabel(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(`${value}T00:00:00`))
}

function statusVariant(
  status: LotCostPerArrobaStatus
): "default" | "destructive" | "outline" | "secondary" {
  if (status === "acima_meta") return "destructive"
  if (status === "sem_arroba") return "outline"
  return "secondary"
}

export function LotCostPerArrobaPanel({
  expenseAllocations,
  lots,
  sales,
}: LotCostPerArrobaPanelProps) {
  const {
    isUsingDefaultGmd,
    resetDefaultGmd,
    setCustomTargetDailyGainKg,
    targetDailyGainKg,
  } = useGmdProjectionTarget()
  const [targetCostPerArroba, setTargetCostPerArroba] = useState(300)
  const summaries = useMemo(
    () =>
      buildLotCostPerArrobaSummaries({
        expenseAllocations,
        lots,
        sales,
        targetCostPerArroba,
        targetDailyGainKg,
      }),
    [expenseAllocations, lots, sales, targetCostPerArroba, targetDailyGainKg]
  )
  const measuredSummaries = summaries.filter(
    (summary) => summary.costPerProducedArroba !== null
  )
  const selectedLines = measuredSummaries.slice(0, 4)
  const chartConfig = selectedLines.reduce<ChartConfig>(
    (config, summary, index) => {
      config[summary.lotId] = {
        color: lineColors[index % lineColors.length],
        label: summary.name,
      }

      return config
    },
    {}
  )
  const weeks = Array.from(
    new Set(
      selectedLines.flatMap((summary) =>
        summary.weeklySeries.map((point) => point.week)
      )
    )
  ).sort()
  const chartData = weeks.map((week) => {
    const point: Record<string, number | string | null> = {
      label: formatWeekLabel(week),
      week,
    }

    for (const summary of selectedLines) {
      point[summary.lotId] =
        summary.weeklySeries.find((item) => item.week === week)
          ?.costPerProducedArroba ?? null
    }

    return point
  })
  const averageCost =
    measuredSummaries.length > 0
      ? measuredSummaries.reduce(
          (total, summary) => total + (summary.costPerProducedArroba ?? 0),
          0
        ) / measuredSummaries.length
      : null
  const aboveTargetCount = summaries.filter(
    (summary) => summary.status === "acima_meta"
  ).length

  function updateTargetCost(value: string) {
    const parsed = Number(value)

    if (Number.isFinite(parsed)) {
      setTargetCostPerArroba(Math.min(10_000, Math.max(0, parsed)))
    }
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-lg font-semibold">
            Custo por arroba produzida
          </h2>
          <p className="text-sm text-muted-foreground">
            Custo acumulado dividido pelas arrobas produzidas por lote.
          </p>
        </div>
        <div className="grid w-full gap-3 sm:max-w-md sm:grid-cols-2">
          <div>
            <Label htmlFor="cost-target">Meta R$/@</Label>
            <Input
              id="cost-target"
              min={0}
              onChange={(event) => updateTargetCost(event.target.value)}
              step={10}
              type="number"
              value={targetCostPerArroba}
            />
          </div>
          <GmdTargetField
            id="cost-gmd"
            isUsingDefault={isUsingDefaultGmd}
            label="GMD projetado"
            onReset={resetDefaultGmd}
            onValueChange={setCustomTargetDailyGainKg}
            value={targetDailyGainKg}
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Custo/@ medio</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {averageCost === null ? "-" : formatCurrency(averageCost)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Lotes acima da meta</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {aboveTargetCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Arrobas produzidas</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatNumber(
                summaries.reduce(
                  (total, summary) => total + summary.producedArrobas,
                  0
                )
              )}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Evolucao semanal de custo/@</CardTitle>
          <CardDescription>
            Serie dos lotes com maior custo atual, comparada com a meta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length ? (
            <ChartContainer
              className="h-[320px] w-full"
              config={chartConfig}
              initialDimension={{ height: 320, width: 900 }}
            >
              <LineChart accessibilityLayer data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  axisLine={false}
                  dataKey="label"
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  axisLine={false}
                  tickFormatter={formatCurrencyCompact}
                  tickLine={false}
                  width={72}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <ReferenceLine
                  stroke="var(--muted-foreground)"
                  strokeDasharray="4 4"
                  y={targetCostPerArroba}
                />
                {selectedLines.map((summary, index) => (
                  <Line
                    connectNulls
                    dataKey={summary.lotId}
                    key={summary.lotId}
                    name={summary.name}
                    stroke={lineColors[index % lineColors.length]}
                    strokeWidth={2}
                    type="monotone"
                  />
                ))}
              </LineChart>
            </ChartContainer>
          ) : (
            <div className="flex min-h-44 items-center justify-center rounded-lg border bg-muted/20 text-sm text-muted-foreground">
              Ainda nao ha ganho suficiente para calcular custo/@.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ranking de custo/@</CardTitle>
          <CardDescription>
            Lotes acima da meta ficam destacados para acao de manejo ou venda.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Custo/@</TableHead>
                <TableHead className="text-right">Meta</TableHead>
                <TableHead className="text-right">Arrobas</TableHead>
                <TableHead className="text-right">Custo total</TableHead>
                <TableHead className="text-right">Dias</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summaries.length ? (
                summaries.map((summary) => (
                  <TableRow key={summary.lotId}>
                    <TableCell className="font-medium">{summary.name}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(summary.status)}>
                        {statusLabels[summary.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary.costPerProducedArroba === null
                        ? "-"
                        : formatCurrency(summary.costPerProducedArroba)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(summary.targetCostPerArroba)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(summary.producedArrobas)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(summary.totalCost)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary.daysObserved}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    className="h-24 text-center text-muted-foreground"
                    colSpan={7}
                  >
                    Nenhum lote cadastrado.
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
