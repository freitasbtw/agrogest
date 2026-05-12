import Link from "next/link"
import {
  AlertTriangleIcon,
  BeefIcon,
  ClockIcon,
  DollarSignIcon,
  FlagIcon,
  HandshakeIcon,
  MapPinnedIcon,
  ReceiptTextIcon,
  TrendingUpIcon,
} from "lucide-react"

import {
  CycleFunnelChart,
  HealthStatusChart,
  ProfitabilityChart,
  SpeciesChart,
} from "@/components/dashboard/dashboard-charts"
import { SetupNotice } from "@/components/setup-notice"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import {
  animalHealthStatusLabels,
  animalSpeciesLabels,
  cultureTypeLabels,
} from "@/lib/schemas/agro"
import type { AnimalHealthStatus } from "@/lib/supabase/database.types"
import {
  getDashboardData,
  type DashboardLotCycleStage,
} from "@/lib/data/agro"

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
  }).format(value)
}

function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    style: "currency",
  }).format(value)
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
  }).format(new Date(`${value}T00:00:00`))
}

function healthStatusVariant(
  status: AnimalHealthStatus
): "destructive" | "secondary" | "outline" {
  if (status === "tratamento") return "destructive"
  if (status === "quarentena") return "outline"
  return "secondary"
}

function resultClassName(value: number): string {
  if (value > 0) return "text-primary"
  if (value < 0) return "text-destructive"
  return "text-muted-foreground"
}

function cycleStageVariant(
  stage: DashboardLotCycleStage
): "default" | "outline" | "secondary" {
  if (stage === "compra") return "outline"
  if (stage === "venda") return "secondary"
  return "default"
}

function cycleStageBorderClass(stage: DashboardLotCycleStage): string {
  if (stage === "compra") return "border-l-accent"
  if (stage === "venda") return "border-l-muted-foreground/40"
  return "border-l-primary"
}

function cycleProgressClass(stage: DashboardLotCycleStage): string {
  if (stage === "compra") return "bg-accent"
  if (stage === "venda") return "bg-muted-foreground"
  return "bg-primary"
}

export default async function DashboardPage() {
  const result = await getDashboardData()
  const {
    breeds,
    cycleFunnel,
    farms,
    healthChart,
    lotCycles,
    lots,
    metrics,
    speciesChart,
  } = result.data
  const recentLots = lots.slice(0, 6)
  const recentFarms = farms.slice(0, 5)
  const breedNameById = new Map(breeds.map((breed) => [breed.id, breed.name]))
  const hasCycleFunnel = cycleFunnel.some((item) => item.total > 0)
  const bottleneckCount = lotCycles.filter(
    (cycle) => cycle.statusLabel === "Gargalo"
  ).length
  const nearSaleCount = lotCycles.filter(
    (cycle) =>
      cycle.statusLabel === "Proximo da venda" ||
      cycle.statusLabel === "Venda parcial"
  ).length

  return (
    <div className="flex flex-col gap-6">
      {result.error && <SetupNotice message={result.error} />}

      {/* Hero banner — verde escuro da marca */}
      <div className="relative overflow-hidden rounded-xl bg-primary px-6 py-6 text-primary-foreground">
        <div className="pointer-events-none absolute -right-8 -top-8 size-48 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-6 right-20 size-28 rounded-full bg-white/5" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-medium uppercase tracking-widest text-primary-foreground/60">
              Gestao que faz o campo avancar
            </p>
            <h1 className="font-heading text-xl font-bold">
              Dashboard operacional
            </h1>
          </div>
          {metrics.treatmentCount > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm">
              <AlertTriangleIcon aria-hidden="true" className="size-4 text-yellow-300" />
              <span>
                {formatInteger(metrics.treatmentCount)} animais requerem atencao
              </span>
            </div>
          )}
        </div>

        <div className="relative mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <span className="font-heading text-5xl font-bold tabular-nums">
            {formatInteger(metrics.animalCount)}
          </span>
          <span className="text-sm text-primary-foreground/70">
            animais no rebanho
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <TrendingUpIcon aria-hidden="true" className="size-3" />
            {formatInteger(metrics.recentEntryCount)} entradas nos ultimos 30 dias
          </span>
        </div>

        <div className="relative mt-3 flex flex-wrap gap-3">
          <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs">
            {formatInteger(metrics.farmCount)} fazendas
          </span>
          <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs">
            {formatNumber(metrics.totalAreaHectares)} ha
          </span>
        </div>
      </div>

      {/* KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-l-[3px] border-l-primary">
          <CardHeader>
            <CardTitle>Fazendas</CardTitle>
            <CardDescription>Unidades cadastradas</CardDescription>
            <CardAction>
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
                <MapPinnedIcon aria-hidden="true" className="size-4 text-primary" />
              </div>
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tabular-nums">
              {metrics.farmCount}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatNumber(metrics.totalAreaHectares)} ha em producao
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-[3px] border-l-primary">
          <CardHeader>
            <CardTitle>Rebanho</CardTitle>
            <CardDescription>Animais ativos</CardDescription>
            <CardAction>
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
                <BeefIcon aria-hidden="true" className="size-4 text-primary" />
              </div>
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tabular-nums">
              {formatInteger(metrics.animalCount)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatInteger(metrics.recentEntryCount)} entradas nos ultimos 30 dias
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-[3px] border-l-accent">
          <CardHeader>
            <CardTitle>Despesas</CardTitle>
            <CardDescription>Total lancado</CardDescription>
            <CardAction>
              <div className="flex size-9 items-center justify-center rounded-lg bg-accent/10">
                <ReceiptTextIcon aria-hidden="true" className="size-4 text-accent" />
              </div>
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(metrics.expenseTotal)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">custo acumulado</p>
          </CardContent>
        </Card>

        <Card className="border-l-[3px] border-l-accent">
          <CardHeader>
            <CardTitle>Vendas</CardTitle>
            <CardDescription>Registros de venda</CardDescription>
            <CardAction>
              <div className="flex size-9 items-center justify-center rounded-lg bg-accent/10">
                <HandshakeIcon aria-hidden="true" className="size-4 text-accent" />
              </div>
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tabular-nums">
              {formatInteger(metrics.salesCount)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">negociacoes fechadas</p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(300px,380px)_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Funil de engorda</CardTitle>
            <CardDescription>Compra - Engorda - Venda</CardDescription>
          </CardHeader>
          <CardContent>
            {hasCycleFunnel ? (
              <CycleFunnelChart cycleFunnel={cycleFunnel} />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-lg border text-sm text-muted-foreground">
                Nenhum lote cadastrado.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-lg font-semibold">
                Ciclos por lote
              </h2>
              <p className="text-sm text-muted-foreground">
                Etapa, dias no cocho e resultado parcial do ciclo.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant={bottleneckCount > 0 ? "destructive" : "secondary"}>
                {formatInteger(bottleneckCount)} gargalos
              </Badge>
              <Badge variant={nearSaleCount > 0 ? "outline" : "secondary"}>
                {formatInteger(nearSaleCount)} proximos da venda
              </Badge>
              <Badge variant="secondary">
                {formatInteger(lotCycles.length)} ciclos
              </Badge>
            </div>
          </div>

          {lotCycles.length ? (
            <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {lotCycles.map((cycle) => (
                <article
                  className={`flex min-h-[258px] flex-col rounded-xl border border-l-[3px] bg-card p-4 text-card-foreground shadow-sm ${cycleStageBorderClass(cycle.stage)}`}
                  key={cycle.lotId}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-heading text-base font-semibold">
                        {cycle.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {animalSpeciesLabels[cycle.species]}
                      </p>
                    </div>
                    <Badge variant={cycleStageVariant(cycle.stage)}>
                      {cycle.stageLabel}
                    </Badge>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-muted/50 p-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ClockIcon aria-hidden="true" className="size-3.5" />
                        Dias no cocho
                      </div>
                      <div className="mt-1 text-lg font-semibold tabular-nums">
                        {formatInteger(cycle.daysOnFeed)}
                      </div>
                    </div>

                    <div className="rounded-lg bg-muted/50 p-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <BeefIcon aria-hidden="true" className="size-3.5" />
                        Saldo
                      </div>
                      <div className="mt-1 text-lg font-semibold tabular-nums">
                        {formatInteger(cycle.currentQuantity)}
                        <span className="text-xs font-normal text-muted-foreground">
                          {" "}
                          / {formatInteger(cycle.initialQuantity)}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg bg-muted/50 p-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <DollarSignIcon aria-hidden="true" className="size-3.5" />
                        Custo/cab.
                      </div>
                      <div className="mt-1 text-sm font-semibold tabular-nums">
                        {formatCurrency(cycle.costPerHead)}
                      </div>
                    </div>

                    <div className="rounded-lg bg-muted/50 p-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <FlagIcon aria-hidden="true" className="size-3.5" />
                        Vendidos
                      </div>
                      <div className="mt-1 text-sm font-semibold tabular-nums">
                        {formatInteger(cycle.soldQuantity)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">
                          Resultado parcial
                        </p>
                        <p
                          className={`mt-1 truncate text-lg font-semibold tabular-nums ${resultClassName(cycle.partialResult)}`}
                        >
                          {formatCurrency(cycle.partialResult)}
                        </p>
                      </div>
                      <Badge variant={cycle.statusVariant}>
                        {cycle.statusLabel}
                      </Badge>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${cycleProgressClass(cycle.stage)}`}
                        style={{ width: `${cycle.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="flex min-h-56 items-center justify-center rounded-xl border bg-card text-sm text-muted-foreground">
              Nenhum lote cadastrado.
            </div>
          )}
        </div>
      </section>

      {/* Gráficos */}
      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Status sanitario</CardTitle>
            <CardDescription>Distribuicao do rebanho por status de saude</CardDescription>
          </CardHeader>
          <CardContent>
            {healthChart.length ? (
              <HealthStatusChart healthChart={healthChart} speciesChart={speciesChart} />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-lg border text-sm text-muted-foreground">
                Nenhum animal cadastrado.
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Composicao do rebanho</CardTitle>
            <CardDescription>Distribuicao por especie animal</CardDescription>
          </CardHeader>
          <CardContent>
            {speciesChart.length ? (
              <SpeciesChart healthChart={healthChart} speciesChart={speciesChart} />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-lg border text-sm text-muted-foreground">
                Nenhum animal cadastrado.
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Rentabilidade mensal */}
      <section>
        <Card>
          <CardHeader>
            <CardTitle>Rentabilidade mensal</CardTitle>
            <CardDescription>Receita bruta de vendas vs despesas lancadas por mes</CardDescription>
          </CardHeader>
          <CardContent>
            {result.data.monthlyFinancials.length ? (
              <ProfitabilityChart monthlyFinancials={result.data.monthlyFinancials} />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-lg border text-sm text-muted-foreground">
                Sem dados financeiros para exibir.
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Atividade recente + Fazendas */}
      <section className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <Card>
          <CardHeader>
            <CardTitle>Ultimas entradas</CardTitle>
            <CardDescription>Lotes cadastrados recentemente</CardDescription>
            <CardAction>
              <Button nativeButton={false} render={<Link href="/animals" />} variant="outline">
                Ver todos
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {recentLots.length ? (
              <ul className="flex flex-col divide-y">
                {recentLots.map((lot) => (
                  <li
                    key={lot.id}
                    className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <BeefIcon aria-hidden="true" className="size-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{lot.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {animalSpeciesLabels[lot.species]}
                        {" · "}
                        {breedNameById.get(lot.breed_id) ?? "Raca removida"}
                        {" · "}
                        {formatDate(lot.entry_date)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="font-semibold tabular-nums">
                        {formatInteger(lot.quantity)}
                      </span>
                      <Badge variant={healthStatusVariant(lot.health_status)}>
                        {animalHealthStatusLabels[lot.health_status]}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                Nenhum lote cadastrado.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fazendas</CardTitle>
            <CardDescription>Propriedades cadastradas</CardDescription>
            <CardAction>
              <Button nativeButton={false} render={<Link href="/farms" />} variant="outline">
                Ver
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {recentFarms.length ? (
              <ul className="flex flex-col gap-2">
                {recentFarms.map((farm) => (
                  <li
                    key={farm.id}
                    className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{farm.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {cultureTypeLabels[farm.culture_type]}
                      </p>
                    </div>
                    <span className="ml-3 shrink-0 text-sm font-medium text-muted-foreground">
                      {formatNumber(farm.area_hectares)} ha
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                Nenhuma fazenda cadastrada.
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
