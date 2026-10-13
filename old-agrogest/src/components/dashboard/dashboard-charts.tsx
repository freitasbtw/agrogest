"use client"

import { Bar, BarChart, CartesianGrid, Cell, Legend, XAxis, YAxis } from "recharts"

import {
  animalHealthStatusLabels,
  animalSpeciesLabels,
} from "@/lib/schemas/agro"
import type { AnimalHealthStatus, AnimalSpecies } from "@/lib/supabase/database.types"
import type { DashboardCycleFunnelItem, MonthlyFinancial } from "@/lib/data/agro"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

type DashboardChartsProps = {
  healthChart: Array<{ status: string; total: number }>
  speciesChart: Array<{ species: string; total: number }>
}

/* Tokens de gráfico do tema (mapeados à identidade visual AgroGest).
   Usam var(--chart-*), que possuem variantes para tema claro e escuro,
   garantindo contraste/legibilidade nos dois modos. */
const BRAND_GREEN_DARK = "var(--chart-1)"
const BRAND_ORANGE = "var(--chart-2)"
const BRAND_GREEN_VIVID = "var(--chart-3)"
const BRAND_DESTRUCTIVE = "var(--destructive)"

const healthStatusColor: Record<string, string> = {
  saudavel: BRAND_GREEN_VIVID,
  vacinado: BRAND_GREEN_DARK,
  quarentena: BRAND_ORANGE,
  tratamento: BRAND_DESTRUCTIVE,
}

const speciesColors = [
  BRAND_GREEN_DARK,
  BRAND_ORANGE,
  BRAND_GREEN_VIVID,
  "var(--chart-4)",
  "var(--chart-5)",
]

const healthChartConfig = {
  total: {
    label: "Animais",
  },
} satisfies ChartConfig

const speciesChartConfig = {
  total: {
    label: "Animais",
  },
} satisfies ChartConfig

const cycleFunnelChartConfig = {
  total: {
    color: BRAND_GREEN_DARK,
    label: "Lotes",
  },
  quantity: {
    color: BRAND_ORANGE,
    label: "Cabecas",
  },
} satisfies ChartConfig

function healthLabel(status: string): string {
  return status in animalHealthStatusLabels
    ? animalHealthStatusLabels[status as AnimalHealthStatus]
    : status
}

function speciesLabel(species: string): string {
  return species in animalSpeciesLabels
    ? animalSpeciesLabels[species as AnimalSpecies]
    : species
}

export function HealthStatusChart({ healthChart }: DashboardChartsProps) {
  const data = healthChart.map((item) => ({
    name: healthLabel(item.status),
    total: item.total,
    color: healthStatusColor[item.status] ?? BRAND_GREEN_DARK,
  }))

  return (
    <ChartContainer className="h-56 w-full" config={healthChartConfig}>
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="name"
          tickLine={false}
          tickMargin={10}
        />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="total" radius={6}>
          {data.map((entry, index) => (
            <Cell key={index} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

const profitabilityChartConfig = {
  revenue: { color: BRAND_GREEN_DARK, label: "Receita" },
  cost: { color: BRAND_ORANGE, label: "Custo" },
} satisfies ChartConfig

function formatMonthLabel(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "2-digit",
  }).format(new Date(`${value}-01T00:00:00`))
}

function formatCurrencyShort(value: number): string {
  if (Math.abs(value) >= 1000) {
    return new Intl.NumberFormat("pt-BR", {
      currency: "BRL",
      maximumFractionDigits: 0,
      notation: "compact",
      style: "currency",
    }).format(value)
  }
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

export function ProfitabilityChart({
  monthlyFinancials,
}: {
  monthlyFinancials: MonthlyFinancial[]
}) {
  const data = monthlyFinancials.map((item) => ({
    ...item,
    name: formatMonthLabel(item.month),
  }))

  return (
    <ChartContainer className="h-56 w-full" config={profitabilityChartConfig}>
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="name"
          tickLine={false}
          tickMargin={10}
        />
        <YAxis
          axisLine={false}
          tickFormatter={formatCurrencyShort}
          tickLine={false}
          width={72}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Legend />
        <Bar dataKey="revenue" fill={BRAND_GREEN_DARK} name="Receita" radius={[4, 4, 0, 0]} />
        <Bar dataKey="cost" fill={BRAND_ORANGE} name="Custo" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  )
}

export function CycleFunnelChart({
  cycleFunnel,
}: {
  cycleFunnel: DashboardCycleFunnelItem[]
}) {
  const data = cycleFunnel.map((item) => ({
    ...item,
    name: item.label,
  }))

  return (
    <ChartContainer className="h-56 w-full" config={cycleFunnelChartConfig}>
      <BarChart
        accessibilityLayer
        data={data}
        layout="vertical"
        margin={{ left: 8, right: 8 }}
      >
        <CartesianGrid horizontal={false} />
        <XAxis
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          type="number"
        />
        <YAxis
          axisLine={false}
          dataKey="name"
          tickLine={false}
          tickMargin={10}
          type="category"
          width={72}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Legend />
        <Bar
          dataKey="total"
          fill={BRAND_GREEN_DARK}
          name="Lotes"
          radius={[0, 6, 6, 0]}
        />
        <Bar
          dataKey="quantity"
          fill={BRAND_ORANGE}
          name="Cabecas"
          radius={[0, 6, 6, 0]}
        />
      </BarChart>
    </ChartContainer>
  )
}

export function SpeciesChart({ speciesChart }: DashboardChartsProps) {
  const data = speciesChart.map((item) => ({
    name: speciesLabel(item.species),
    total: item.total,
  }))

  return (
    <ChartContainer className="h-56 w-full" config={speciesChartConfig}>
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="name"
          tickLine={false}
          tickMargin={10}
        />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="total" radius={6}>
          {data.map((_, index) => (
            <Cell
              key={index}
              fill={speciesColors[index % speciesColors.length]}
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
