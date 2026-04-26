"use client"

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"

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

const healthChartConfig = {
  total: {
    label: "Animais",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

const speciesChartConfig = {
  total: {
    label: "Animais",
    color: "var(--chart-2)",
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
  }))

  return (
    <ChartContainer className="h-64 w-full" config={healthChartConfig}>
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="name"
          tickLine={false}
          tickMargin={10}
        />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="total" fill="var(--color-total)" radius={6} />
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
    <ChartContainer className="h-64 w-full" config={speciesChartConfig}>
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="name"
          tickLine={false}
          tickMargin={10}
        />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="total" fill="var(--color-total)" radius={6} />
      </BarChart>
    </ChartContainer>
  )
}

