"use client"

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

export type SalesBreakEvenChartItem = {
  breakEvenPrice: number
  marketPrice: number | null
  name: string
}

const breakEvenChartConfig = {
  breakEvenPrice: {
    color: "var(--primary)",
    label: "Break-even",
  },
  marketPrice: {
    color: "var(--accent)",
    label: "Mercado",
  },
} satisfies ChartConfig

const chartLabels: Record<string, string> = {
  "Break-even": "Break-even",
  Mercado: "Mercado",
  breakEvenPrice: "Break-even",
  marketPrice: "Mercado",
}

function formatCurrencyShort(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    notation: Math.abs(value) >= 1000 ? "compact" : "standard",
    style: "currency",
  }).format(value)
}

function shortLotName(value: string): string {
  return value.length > 14 ? `${value.slice(0, 13)}...` : value
}

export function SalesBreakEvenChart({
  data,
}: {
  data: SalesBreakEvenChartItem[]
}) {
  return (
    <ChartContainer className="h-72 w-full" config={breakEvenChartConfig}>
      <LineChart
        accessibilityLayer
        data={data}
        margin={{ bottom: 8, left: 8, right: 12, top: 8 }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="name"
          interval={0}
          tickFormatter={shortLotName}
          tickLine={false}
          tickMargin={10}
        />
        <YAxis
          axisLine={false}
          tickFormatter={formatCurrencyShort}
          tickLine={false}
          width={72}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <>
                  <span className="text-muted-foreground">
                    {chartLabels[String(name)] ?? String(name)}
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {typeof value === "number"
                      ? `${formatCurrencyShort(value)} / @`
                      : String(value)}
                  </span>
                </>
              )}
              labelFormatter={(label) => String(label)}
            />
          }
        />
        <Legend />
        <Line
          connectNulls={false}
          dataKey="breakEvenPrice"
          dot
          name="Break-even"
          stroke="var(--color-breakEvenPrice)"
          strokeWidth={2}
          type="monotone"
        />
        <Line
          connectNulls={false}
          dataKey="marketPrice"
          dot
          name="Mercado"
          stroke="var(--color-marketPrice)"
          strokeDasharray="4 4"
          strokeWidth={2}
          type="monotone"
        />
      </LineChart>
    </ChartContainer>
  )
}
