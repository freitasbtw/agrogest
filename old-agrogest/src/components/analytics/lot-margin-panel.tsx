"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type {
  LotMarginPriceSource,
  LotMarginSummary,
} from "@/lib/domain/finance"

type LotMarginPanelProps = {
  summaries: LotMarginSummary[]
}

const chartConfig = {
  allocatedExpenses: { color: "#ff6f1e", label: "Despesas" },
  deficit: { color: "oklch(0.577 0.245 27.325)", label: "Deficit" },
  initialCost: {
    theme: { light: "#0c502f", dark: "#5ec27e" },
    label: "Custo inicial",
  },
  margin: { color: "#00bf63", label: "Margem" },
} satisfies ChartConfig

const priceSourceLabels: Record<LotMarginPriceSource, string> = {
  historico_lote: "Historico do lote",
  referencia_geral: "Referencia geral",
  referencia_perfil: "Referencia do perfil",
  sem_referencia: "Sem referencia",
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

function formatPercent(value: number | null): string {
  if (value === null) {
    return "Sem preco"
  }

  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
    style: "percent",
  }).format(value)
}

function statusVariant(
  status: LotMarginSummary["status"]
): "default" | "destructive" | "outline" | "secondary" {
  if (status === "prejuizo") return "destructive"
  if (status === "sem_preco") return "outline"
  return "secondary"
}

function statusLabel(status: LotMarginSummary["status"]): string {
  if (status === "prejuizo") return "Prejuizo"
  if (status === "sem_preco") return "Sem preco"
  return "Lucro"
}

export function LotMarginPanel({ summaries }: LotMarginPanelProps) {
  const consolidatedMargin = summaries.reduce(
    (total, summary) => total + summary.projectedMargin,
    0
  )
  const projectedRevenue = summaries.reduce(
    (total, summary) => total + summary.projectedRevenue,
    0
  )
  const totalCost = summaries.reduce(
    (total, summary) => total + summary.totalCost,
    0
  )
  const riskCount = summaries.filter((summary) => summary.status === "prejuizo")
    .length
  const missingPriceCount = summaries.filter(
    (summary) => summary.status === "sem_preco"
  ).length
  const chartData = summaries.slice(0, 8).map((summary) => ({
    allocatedExpenses: summary.allocatedExpenses,
    deficit: Math.max(0, -summary.projectedMargin),
    initialCost: summary.initialCost,
    margin: Math.max(0, summary.projectedMargin),
    name: summary.name,
  }))

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Margem projetada</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(consolidatedMargin)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Receita esperada</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(projectedRevenue)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Custo acumulado</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totalCost)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pontos de atencao</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {riskCount + missingPriceCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Composicao de custo e margem</CardTitle>
          <CardDescription>
            Barras por lote com custo inicial, despesas rateadas e margem
            projetada.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length ? (
            <ChartContainer
              className="h-[340px] w-full"
              config={chartConfig}
              initialDimension={{ height: 340, width: 900 }}
            >
              <BarChart
                accessibilityLayer
                data={chartData}
                layout="vertical"
                margin={{ left: 8, right: 16 }}
              >
                <CartesianGrid horizontal={false} />
                <XAxis
                  axisLine={false}
                  tickFormatter={formatCurrencyCompact}
                  tickLine={false}
                  type="number"
                />
                <YAxis
                  axisLine={false}
                  dataKey="name"
                  tickLine={false}
                  tickMargin={8}
                  type="category"
                  width={120}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Bar
                  dataKey="initialCost"
                  fill="var(--color-initialCost)"
                  name="Custo inicial"
                  radius={[0, 0, 0, 0]}
                  stackId="total"
                />
                <Bar
                  dataKey="allocatedExpenses"
                  fill="var(--color-allocatedExpenses)"
                  name="Despesas"
                  radius={[0, 0, 0, 0]}
                  stackId="total"
                />
                <Bar
                  dataKey="margin"
                  fill="var(--color-margin)"
                  name="Margem"
                  radius={[0, 6, 6, 0]}
                  stackId="total"
                />
                <Bar
                  dataKey="deficit"
                  fill="var(--color-deficit)"
                  name="Deficit"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ChartContainer>
          ) : (
            <div className="flex min-h-48 items-center justify-center rounded-lg border bg-muted/20 text-sm text-muted-foreground">
              Cadastre lotes para visualizar a margem em tempo real.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Margem por lote</CardTitle>
          <CardDescription>
            Receita realizada mais receita esperada sobre o saldo atual,
            descontando custos acumulados.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead className="text-right">Custo</TableHead>
                <TableHead className="text-right">Receita</TableHead>
                <TableHead className="text-right">Margem</TableHead>
                <TableHead className="text-right">Break-even/@</TableHead>
                <TableHead>Preco usado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summaries.length ? (
                summaries.map((summary) => (
                  <TableRow key={summary.lotId}>
                    <TableCell className="font-medium">{summary.name}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(summary.status)}>
                        {statusLabel(summary.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary.currentQuantity}/{summary.initialQuantity}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(summary.totalCost)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(summary.projectedRevenue)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span
                        className={
                          summary.projectedMargin < 0
                            ? "text-destructive"
                            : "text-primary"
                        }
                      >
                        {formatCurrency(summary.projectedMargin)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {formatPercent(summary.marginPercent)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary.breakEvenPricePerArroba === null
                        ? "-"
                        : formatCurrency(summary.breakEvenPricePerArroba)}
                    </TableCell>
                    <TableCell>
                      <span className="block">
                        {summary.estimatedPricePerArroba === null
                          ? "Sem preco"
                          : `${formatCurrency(summary.estimatedPricePerArroba)}/@`}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {priceSourceLabels[summary.priceSource]} -{" "}
                        {formatNumber(summary.expectedArrobas)} @ esperadas
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    className="h-24 text-center text-muted-foreground"
                    colSpan={8}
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
