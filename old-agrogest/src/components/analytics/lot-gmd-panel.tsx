"use client"

import { useMemo } from "react"
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  GmdTargetField,
  useGmdProjectionTarget,
} from "@/components/analytics/gmd-target-field"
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
  buildLotGmdSummaries,
  type LotGmdLotInput,
  type LotGmdSaleInput,
  type LotGmdStatus,
} from "@/lib/domain/finance"

type LotGmdPanelProps = {
  lots: LotGmdLotInput[]
  sales: LotGmdSaleInput[]
}

const chartConfig = {
  observedWeightKg: {
    theme: { light: "#0c502f", dark: "#5ec27e" },
    label: "Peso vivo real",
  },
  targetWeightKg: { color: "#ff6f1e", label: "Peso meta" },
} satisfies ChartConfig

const statusLabels: Record<LotGmdStatus, string> = {
  abaixo_meta: "Abaixo da meta",
  acima_meta: "Acima da meta",
  em_meta: "Na meta",
  historico_parcial: "Historico parcial",
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)
}

function statusVariant(
  status: LotGmdStatus
): "default" | "destructive" | "outline" | "secondary" {
  if (status === "abaixo_meta") return "destructive"
  if (status === "historico_parcial") return "outline"
  return "secondary"
}

export function LotGmdPanel({ lots, sales }: LotGmdPanelProps) {
  const {
    isUsingDefaultGmd,
    resetDefaultGmd,
    setCustomTargetDailyGainKg,
    targetDailyGainKg,
  } = useGmdProjectionTarget()
  const summaries = useMemo(
    () =>
      buildLotGmdSummaries({
        lots,
        sales,
        targetDailyGainKg,
      }),
    [lots, sales, targetDailyGainKg]
  )
  const measuredLots = summaries.filter(
    (summary) => summary.actualDailyGainKg !== null
  )
  const belowTargetCount = summaries.filter(
    (summary) => summary.status === "abaixo_meta"
  ).length
  const averageGmd =
    measuredLots.length > 0
      ? measuredLots.reduce(
          (total, summary) => total + (summary.actualDailyGainKg ?? 0),
          0
        ) / measuredLots.length
      : null
  const chartData = summaries.slice(0, 10).map((summary) => ({
    name: summary.name,
    observedWeightKg: summary.observedWeightKg,
    targetWeightKg: summary.targetWeightKg,
  }))

  const partialHistoryCount = summaries.filter(
    (summary) => summary.status === "historico_parcial"
  ).length

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <Card size="sm">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="font-heading text-lg font-semibold">
              GMD real vs meta
            </CardTitle>
            <CardDescription className="mt-1">
              Compara peso vivo observado na venda com a curva-meta de ganho medio diario.
            </CardDescription>
          </div>
          <GmdTargetField
            className="w-full shrink-0 sm:w-60"
            id="target-gmd"
            isUsingDefault={isUsingDefaultGmd}
            label="Meta GMD kg/dia"
            onReset={resetDefaultGmd}
            onValueChange={setCustomTargetDailyGainKg}
            value={targetDailyGainKg}
          />
        </CardHeader>
        <CardContent className="grid grid-cols-1 divide-y rounded-lg border bg-muted/30 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground">
              GMD medio medido
            </p>
            <p className="mt-0.5 font-heading text-xl font-semibold tabular-nums">
              {averageGmd === null ? "-" : `${formatNumber(averageGmd)} kg/dia`}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground">
              Abaixo da meta
            </p>
            <p className="mt-0.5 font-heading text-xl font-semibold tabular-nums">
              {belowTargetCount}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground">
              Historico parcial
            </p>
            <p className="mt-0.5 font-heading text-xl font-semibold tabular-nums">
              {partialHistoryCount}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Curva real x curva-meta</CardTitle>
          <CardDescription>
            Peso observado contra o peso esperado pela meta de GMD configurada.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length ? (
            <ChartContainer
              className="h-[280px] w-full"
              config={chartConfig}
              initialDimension={{ height: 280, width: 900 }}
            >
              <LineChart accessibilityLayer data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  axisLine={false}
                  dataKey="name"
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  axisLine={false}
                  tickFormatter={(value) => `${value} kg`}
                  tickLine={false}
                  width={64}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Line
                  dataKey="observedWeightKg"
                  name="Peso vivo real"
                  stroke="var(--color-observedWeightKg)"
                  strokeWidth={2}
                  type="monotone"
                />
                <Line
                  dataKey="targetWeightKg"
                  name="Peso meta"
                  stroke="var(--color-targetWeightKg)"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  type="monotone"
                />
              </LineChart>
            </ChartContainer>
          ) : (
            <div className="flex min-h-40 items-center justify-center rounded-lg border bg-muted/20 text-sm text-muted-foreground">
              Cadastre lotes para visualizar a curva de GMD.
            </div>
          )}
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Desvios por lote</CardTitle>
          <CardDescription>
            O desvio usa o peso vivo informado na ultima venda. Vendas antigas
            sem peso vivo ficam como historico parcial.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Dias</TableHead>
                <TableHead className="text-right">Peso real</TableHead>
                <TableHead className="text-right">Peso meta</TableHead>
                <TableHead className="text-right">GMD real</TableHead>
                <TableHead className="text-right">Desvio</TableHead>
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
                      {summary.daysObserved}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(summary.observedWeightKg)} kg
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(summary.targetWeightKg)} kg
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary.actualDailyGainKg === null
                        ? "-"
                        : `${formatNumber(summary.actualDailyGainKg)} kg/dia`}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary.deviationKg === null
                        ? "-"
                        : `${formatNumber(summary.deviationKg)} kg`}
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
