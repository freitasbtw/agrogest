"use client"

import { useMemo, useState } from "react"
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
  observedWeightKg: { color: "#0c502f", label: "Peso real" },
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
  const [targetDailyGainKg, setTargetDailyGainKg] = useState(1.2)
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

  function handleTargetChange(value: string) {
    const parsed = Number(value)

    if (!Number.isFinite(parsed)) {
      return
    }

    setTargetDailyGainKg(Math.min(4, Math.max(0, parsed)))
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-lg font-semibold">
            GMD real vs meta
          </h2>
          <p className="text-sm text-muted-foreground">
            Compara o peso observado com a curva-meta de ganho medio diario.
          </p>
        </div>
        <div className="w-full max-w-48">
          <Label htmlFor="target-gmd">Meta GMD kg/dia</Label>
          <Input
            id="target-gmd"
            min={0}
            onChange={(event) => handleTargetChange(event.target.value)}
            step={0.05}
            type="number"
            value={targetDailyGainKg}
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>GMD medio medido</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {averageGmd === null ? "-" : `${formatNumber(averageGmd)} kg/dia`}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Abaixo da meta</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {belowTargetCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Historico parcial</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {
                summaries.filter(
                  (summary) => summary.status === "historico_parcial"
                ).length
              }
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Curva real x curva-meta</CardTitle>
          <CardDescription>
            Peso observado contra o peso esperado pela meta de GMD configurada.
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
                  name="Peso real"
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
            <div className="flex min-h-44 items-center justify-center rounded-lg border bg-muted/20 text-sm text-muted-foreground">
              Cadastre lotes para visualizar a curva de GMD.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Desvios por lote</CardTitle>
          <CardDescription>
            O desvio usa a ultima venda como pesagem real quando houver.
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
