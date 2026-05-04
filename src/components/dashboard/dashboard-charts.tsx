"use client"

import { Bar, BarChart, CartesianGrid, Cell, XAxis } from "recharts"

import {
  animalHealthStatusLabels,
  animalSpeciesLabels,
} from "@/lib/schemas/agro"
import type { AnimalHealthStatus, AnimalSpecies } from "@/lib/supabase/database.types"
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

/* Cores da identidade visual AgroGest */
const BRAND_GREEN_DARK = "#0c502f"
const BRAND_ORANGE = "#ff6f1e"
const BRAND_GREEN_VIVID = "#00bf63"
const BRAND_DESTRUCTIVE = "oklch(0.577 0.245 27.325)"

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
  "#3b82f6",
  "#8b5cf6",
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
