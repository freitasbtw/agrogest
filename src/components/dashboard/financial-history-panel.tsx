"use client"

import { useState } from "react"
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  XAxis,
  YAxis,
} from "recharts"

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
import type { FinancialHistoryPoint } from "@/lib/data/agro"
import type { AnimalLot, Farm } from "@/lib/supabase/database.types"

type FinancialHistoryPanelProps = {
  farms: Farm[]
  history: FinancialHistoryPoint[]
  lots: AnimalLot[]
}

type AggregatedMonth = {
  cost: number
  label: string
  loss: number
  month: string
  result: number
  revenue: number
}

const chartConfig = {
  cost: { color: "#ff6f1e", label: "Custos" },
  loss: { color: "oklch(0.577 0.245 27.325)", label: "Perdas" },
  result: { color: "#0c502f", label: "Resultado" },
  revenue: { color: "#00bf63", label: "Receita" },
} satisfies ChartConfig

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function formatMonth(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "2-digit",
  }).format(new Date(`${value}-01T00:00:00`))
}

function addMonths(month: string, amount: number): string {
  const date = new Date(`${month}-01T00:00:00`)
  date.setMonth(date.getMonth() + amount)

  return date.toISOString().substring(0, 7)
}

function monthRange(start: string, end: string): string[] {
  const months: string[] = []

  for (let current = start; current <= end; current = addMonths(current, 1)) {
    months.push(current)
  }

  return months
}

function aggregateHistory({
  history,
  period,
}: {
  history: FinancialHistoryPoint[]
  period: string
}): AggregatedMonth[] {
  if (history.length === 0) {
    return []
  }

  const sortedMonths = Array.from(new Set(history.map((point) => point.month))).sort()
  const lastMonth = sortedMonths.at(-1)

  if (!lastMonth) {
    return []
  }

  const firstMonth =
    period === "all"
      ? sortedMonths[0]
      : addMonths(lastMonth, -(Number(period) - 1))
  const months = monthRange(firstMonth, lastMonth)
  const valuesByMonth = new Map<string, AggregatedMonth>(
    months.map((month) => [
      month,
      {
        cost: 0,
        label: formatMonth(month),
        loss: 0,
        month,
        result: 0,
        revenue: 0,
      },
    ])
  )

  for (const point of history) {
    if (point.month < firstMonth || point.month > lastMonth) {
      continue
    }

    const current = valuesByMonth.get(point.month)

    if (!current) continue

    current.cost += point.cost
    current.loss += point.loss
    current.revenue += point.revenue
    current.result = current.revenue - current.cost - current.loss
  }

  return Array.from(valuesByMonth.values())
}

export function FinancialHistoryPanel({
  farms,
  history,
  lots,
}: FinancialHistoryPanelProps) {
  const [selectedFarmId, setSelectedFarmId] = useState("all")
  const [selectedLotId, setSelectedLotId] = useState("all")
  const [period, setPeriod] = useState("6")
  const availableLots =
    selectedFarmId === "all"
      ? lots
      : lots.filter((lot) => lot.farm_id === selectedFarmId)
  const filteredHistory = history.filter((point) => {
    if (selectedFarmId !== "all" && point.farmId !== selectedFarmId) {
      return false
    }

    if (selectedLotId !== "all" && point.lotId !== selectedLotId) {
      return false
    }

    return true
  })
  const monthlyData = aggregateHistory({
    history: filteredHistory,
    period,
  })
  const totals = monthlyData.reduce(
    (total, month) => ({
      cost: total.cost + month.cost,
      loss: total.loss + month.loss,
      result: total.result + month.result,
      revenue: total.revenue + month.revenue,
    }),
    { cost: 0, loss: 0, result: 0, revenue: 0 }
  )

  function updateFarm(value: string) {
    setSelectedFarmId(value)
    setSelectedLotId("all")
  }

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-heading text-xl font-semibold">
            Dashboard financeiro
          </h2>
          <p className="text-sm text-muted-foreground">
            Historico mensal consolidado por vendas, despesas rateadas e
            perdas.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3 lg:min-w-[560px]">
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            onChange={(event) => setPeriod(event.target.value)}
            value={period}
          >
            <option value="6">Ultimos 6 meses</option>
            <option value="12">Ultimos 12 meses</option>
            <option value="all">Todo historico</option>
          </select>
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            onChange={(event) => updateFarm(event.target.value)}
            value={selectedFarmId}
          >
            <option value="all">Todas fazendas</option>
            {farms.map((farm) => (
              <option key={farm.id} value={farm.id}>
                {farm.name}
              </option>
            ))}
          </select>
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            onChange={(event) => setSelectedLotId(event.target.value)}
            value={selectedLotId}
          >
            <option value="all">Todos lotes</option>
            {availableLots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Receita</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.revenue)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Custos</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.cost)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Perdas</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.loss)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Resultado</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.result)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Serie historica mensal</CardTitle>
          <CardDescription>
            Meses sem movimento aparecem zerados para nao parecer erro.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {monthlyData.length ? (
            <ChartContainer
              className="h-[320px] w-full"
              config={chartConfig}
              initialDimension={{ height: 320, width: 900 }}
            >
              <ComposedChart accessibilityLayer data={monthlyData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  axisLine={false}
                  dataKey="label"
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  axisLine={false}
                  tickFormatter={formatCurrency}
                  tickLine={false}
                  width={88}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Bar
                  dataKey="revenue"
                  fill="var(--color-revenue)"
                  name="Receita"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="cost"
                  fill="var(--color-cost)"
                  name="Custos"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="loss"
                  fill="var(--color-loss)"
                  name="Perdas"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  dataKey="result"
                  name="Resultado"
                  stroke="var(--color-result)"
                  strokeWidth={2}
                  type="monotone"
                />
              </ComposedChart>
            </ChartContainer>
          ) : (
            <div className="flex min-h-44 items-center justify-center rounded-lg border bg-muted/20 text-sm text-muted-foreground">
              Sem movimentacao financeira para o filtro selecionado.
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
