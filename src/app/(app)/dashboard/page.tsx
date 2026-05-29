import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  BeefIcon,
  ChevronRightIcon,
  ClockIcon,
  DollarSignIcon,
  FlagIcon,
  LayersIcon,
  MinusIcon,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"

import { FinancialHistoryPanel } from "@/components/dashboard/financial-history-panel"
import { DashboardOnboarding } from "@/components/onboarding/dashboard-onboarding"
import { SetupNotice } from "@/components/setup-notice"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/ui/empty-state"
import { calculateBreakEvenPricePerArroba } from "@/lib/domain/finance"
import { animalSpeciesLabels } from "@/lib/schemas/agro"
import {
  getDashboardData,
  type DashboardLotCycleStage,
} from "@/lib/data/agro"
import {
  getSingleSearchParam,
  resolveFarmViewId,
  type SearchParamsRecord,
} from "@/lib/data/farm-view"
import { requireFarmPageAccess } from "@/lib/data/farm-access"
import { getOnboardingState } from "@/lib/data/onboarding"
import { cn } from "@/lib/utils"

function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    style: "currency",
  }).format(value)
}

function formatSignedCurrency(value: number): string {
  const formatted = formatCurrency(Math.abs(value))

  if (value > 0) return `+${formatted}`
  if (value < 0) return `-${formatted}`
  return formatted
}

function resultClassName(value: number): string {
  if (value > 0) return "text-primary"
  if (value < 0) return "text-destructive"
  return "text-muted-foreground"
}

type CardTone = "bad" | "good" | "neutral"

type ProducerSummaryCard = {
  description: string
  highlightValue?: boolean
  href: string
  icon: LucideIcon
  label: string
  tone: CardTone
  trend: "down" | "flat" | "up"
  trendLabel?: string
  trendTone?: CardTone
  value: string
}

type DashboardPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

function trendIcon(trend: ProducerSummaryCard["trend"]): LucideIcon {
  if (trend === "up") return ArrowUpRightIcon
  if (trend === "down") return ArrowDownRightIcon
  return MinusIcon
}

function trendPillClass(tone: CardTone): string {
  if (tone === "good") return "bg-primary/10 text-primary"
  if (tone === "bad") return "bg-destructive/10 text-destructive"
  return "bg-muted text-muted-foreground"
}

function valueToneClass(tone: CardTone): string {
  if (tone === "good") return "text-primary"
  if (tone === "bad") return "text-destructive"
  return "text-foreground"
}

function toneIconClass(tone: CardTone): string {
  if (tone === "good") return "bg-primary/10 text-primary"
  if (tone === "bad") return "bg-destructive/10 text-destructive"
  return "bg-accent/10 text-accent"
}

function buildProducerSummaryCards(
  data: Awaited<ReturnType<typeof getDashboardData>>["data"]
): ProducerSummaryCard[] {
  const { lotCycles, lots, metrics, monthlyFinancials } = data
  const lotById = new Map(lots.map((lot) => [lot.id, lot]))
  const activeCycles = lotCycles.filter((cycle) => cycle.currentQuantity > 0)
  const totalActiveArrobas = activeCycles.reduce((total, cycle) => {
    const lot = lotById.get(cycle.lotId)

    return total + (lot ? (cycle.currentQuantity * lot.entry_weight_kg) / 15 : 0)
  }, 0)
  const totalActiveCost = activeCycles.reduce(
    (total, cycle) => total + cycle.totalCost,
    0
  )
  const costPerArroba =
    totalActiveArrobas > 0 ? totalActiveCost / totalActiveArrobas : 0
  const hasActiveCycles = activeCycles.length > 0
  const currentMargin = activeCycles.reduce(
    (total, cycle) => total + cycle.partialResult,
    0
  )
  const latestMonth = monthlyFinancials.at(-1)
  const previousMonth = monthlyFinancials.at(-2)
  const marginVariation =
    latestMonth && previousMonth ? latestMonth.result - previousMonth.result : 0
  const breakEvenValues = activeCycles
    .map((cycle) => {
      const lot = lotById.get(cycle.lotId)

      if (!lot) return null

      return calculateBreakEvenPricePerArroba({
        averageWeightKg: lot.entry_weight_kg,
        quantitySold: cycle.currentQuantity,
        totalCost: Math.max(0, cycle.totalCost - cycle.netRevenue),
      })
    })
    .filter((value): value is number => value !== null)
  const averageBreakEven =
    breakEvenValues.length > 0
      ? breakEvenValues.reduce((total, value) => total + value, 0) /
        breakEvenValues.length
      : 0

  const marginTone: CardTone = !hasActiveCycles
    ? "neutral"
    : currentMargin >= 0
      ? "good"
      : "bad"
  const marginVariationTone: CardTone = !hasActiveCycles
    ? "neutral"
    : marginVariation > 0
      ? "good"
      : marginVariation < 0
        ? "bad"
        : "neutral"
  const marginTrend: ProducerSummaryCard["trend"] = !hasActiveCycles
    ? "flat"
    : marginVariation > 0
      ? "up"
      : marginVariation < 0
        ? "down"
        : "flat"

  return [
    {
      description: "Cabeças no rebanho",
      href: "/animals",
      icon: BeefIcon,
      label: "Total de animais",
      tone: metrics.recentEntryCount > 0 ? "good" : "neutral",
      trend: metrics.recentEntryCount > 0 ? "up" : "flat",
      trendLabel:
        metrics.recentEntryCount > 0
          ? `+${formatInteger(metrics.recentEntryCount)} em 30d`
          : undefined,
      trendTone: metrics.recentEntryCount > 0 ? "good" : "neutral",
      value: formatInteger(metrics.animalCount),
    },
    {
      description: `${formatInteger(activeCycles.length)} ${activeCycles.length === 1 ? "lote ativo" : "lotes ativos"}`,
      href: "/analytics",
      icon: DollarSignIcon,
      label: "Custo/@ consolidado",
      tone: "neutral",
      trend: "flat",
      value: totalActiveArrobas > 0 ? formatCurrency(costPerArroba) : "-",
    },
    {
      description: hasActiveCycles
        ? "Resultado parcial dos ciclos"
        : "Sem lotes ativos",
      highlightValue: hasActiveCycles,
      href: "/analytics",
      icon: ArrowUpRightIcon,
      label: "Margem atual",
      tone: marginTone,
      trend: marginTrend,
      trendLabel:
        hasActiveCycles && marginVariation !== 0
          ? `${formatSignedCurrency(marginVariation)} vs mês anterior`
          : undefined,
      trendTone: marginVariationTone,
      value: hasActiveCycles ? formatCurrency(currentMargin) : "-",
    },
    {
      description: "Preço mínimo médio dos lotes ativos",
      href: "/sales",
      icon: FlagIcon,
      label: "Break-even",
      tone: "neutral",
      trend: "flat",
      value: averageBreakEven > 0 ? `${formatCurrency(averageBreakEven)}/@` : "-",
    },
  ]
}

function hrefWithFarmId(href: string, farmId: string | null) {
  if (!farmId) return href

  return `${href}?farmId=${encodeURIComponent(farmId)}`
}

function cycleStageBadgeClass(stage: DashboardLotCycleStage): string {
  if (stage === "compra")
    return "border-accent/30 bg-accent/10 text-accent"
  if (stage === "venda")
    return "border-border bg-muted text-muted-foreground"
  return "border-primary/30 bg-primary/10 text-primary"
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

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  await requireFarmPageAccess("dashboard")
  const params = await searchParams
  const [result, onboardingResult] = await Promise.all([
    getDashboardData({ farmId: getSingleSearchParam(params, "farmId") }),
    getOnboardingState(),
  ])
  const selectedFarmId = resolveFarmViewId(params, result.data.farms)
  const { lotCycles } = result.data
  const producerSummaryCards = buildProducerSummaryCards(result.data)
  const bottleneckCount = lotCycles.filter(
    (cycle) => cycle.statusLabel === "Gargalo"
  ).length
  const nearSaleCount = lotCycles.filter(
    (cycle) =>
      cycle.statusLabel === "Próximo da venda" ||
      cycle.statusLabel === "Venda parcial"
  ).length

  return (
    <div className="flex flex-col gap-8">
      {result.error && <SetupNotice message={result.error} />}
      {onboardingResult.error && <SetupNotice message={onboardingResult.error} />}
      <DashboardOnboarding state={onboardingResult.data} />

      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Indicadores principais
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {producerSummaryCards.map((card) => {
            const TrendIcon = trendIcon(card.trend)
            const showTrendPill = Boolean(card.trendLabel)
            const isEmpty = card.value === "-"

            return (
              <Link
                className="group flex flex-col rounded-xl border border-border/70 bg-card p-5 text-card-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:border-border hover:shadow-md"
                href={hrefWithFarmId(card.href, selectedFarmId)}
                key={card.label}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`flex size-9 items-center justify-center rounded-full ${toneIconClass(card.tone)}`}>
                    <card.icon aria-hidden="true" className="size-4.5" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {card.label}
                  </p>
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="ml-auto size-4 text-muted-foreground/30 transition-all group-hover:translate-x-0.5 group-hover:text-muted-foreground"
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1.5">
                  <p
                    className={cn(
                      "truncate text-3xl font-bold tabular-nums tracking-tight",
                      isEmpty
                        ? "text-2xl font-semibold text-muted-foreground/40"
                        : card.highlightValue
                          ? valueToneClass(card.tone)
                          : "text-foreground"
                    )}
                  >
                    {isEmpty ? "—" : card.value}
                  </p>
                  {showTrendPill && (
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-semibold tabular-nums",
                        trendPillClass(card.trendTone ?? card.tone)
                      )}
                    >
                      <TrendIcon aria-hidden="true" className="size-3" />
                      {card.trendLabel}
                    </span>
                  )}
                </div>
                <div className="mt-4 border-t border-border/60 pt-3">
                  <p className="truncate text-xs text-muted-foreground">
                    {card.description}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <FinancialHistoryPanel
        farms={result.data.farms}
        history={result.data.financialHistory}
        lots={result.data.lots}
        timeline={result.data.financialTimeline}
      />

      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Ciclos por lote
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Etapa, dias no cocho e resultado parcial do ciclo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Badge variant={bottleneckCount > 0 ? "destructive" : "secondary"} className="px-2.5 py-0.5">
              {formatInteger(bottleneckCount)} gargalos
            </Badge>
            <Badge
              variant={nearSaleCount > 0 ? "default" : "secondary"}
              className={cn(
                "px-2.5 py-0.5",
                nearSaleCount > 0 &&
                  "bg-accent text-accent-foreground hover:bg-accent/90"
              )}
            >
              {formatInteger(nearSaleCount)} próximos da venda
            </Badge>
            <Badge variant="secondary" className="px-2.5 py-0.5 text-muted-foreground">
              {formatInteger(lotCycles.length)} ciclos
            </Badge>
          </div>
        </div>

        {lotCycles.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {lotCycles.map((cycle) => (
              <article
                className={`flex min-h-[258px] flex-col rounded-xl border border-l-[4px] bg-card p-5 text-card-foreground shadow-sm transition-all hover:bg-muted/10 hover:shadow-md ${cycleStageBorderClass(cycle.stage)}`}
                key={cycle.lotId}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-heading text-lg font-semibold tracking-tight">
                      {cycle.name}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {animalSpeciesLabels[cycle.species]}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "border px-2.5 py-0.5",
                      cycleStageBadgeClass(cycle.stage)
                    )}
                  >
                    {cycle.stageLabel}
                  </Badge>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-muted/40 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <ClockIcon aria-hidden="true" className="size-3.5" />
                      Dias no cocho
                    </div>
                    <div className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight">
                      {formatInteger(cycle.daysOnFeed)}
                    </div>
                  </div>

                  <div className="rounded-lg bg-muted/40 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <BeefIcon aria-hidden="true" className="size-3.5" />
                      Saldo
                    </div>
                    <div className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight">
                      {formatInteger(cycle.currentQuantity)}
                      <span className="text-sm font-normal text-muted-foreground">
                        {" "}
                        / {formatInteger(cycle.initialQuantity)}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-muted/40 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <DollarSignIcon aria-hidden="true" className="size-3.5" />
                      Custo/cab.
                    </div>
                    <div className="mt-1.5 text-base font-semibold tabular-nums tracking-tight">
                      {formatCurrency(cycle.costPerHead)}
                    </div>
                  </div>

                  <div className="rounded-lg bg-muted/40 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <FlagIcon aria-hidden="true" className="size-3.5" />
                      Vendidos
                    </div>
                    <div className="mt-1.5 text-base font-semibold tabular-nums tracking-tight">
                      {formatInteger(cycle.soldQuantity)}
                    </div>
                  </div>
                </div>

                <div className="mt-auto pt-6">
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">
                        Resultado parcial
                      </p>
                      <p
                        className={`mt-1 truncate text-2xl font-bold tabular-nums tracking-tight ${resultClassName(cycle.partialResult)}`}
                      >
                        {formatCurrency(cycle.partialResult)}
                      </p>
                    </div>
                    <Badge variant={cycle.statusVariant} className="mb-0.5">
                      {cycle.statusLabel}
                    </Badge>
                  </div>
                  <div className="mt-4 h-2.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ease-in-out ${cycleProgressClass(cycle.stage)}`}
                      style={{ width: `${cycle.progressPercent}%` }}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed bg-card">
            <EmptyState
              action={{ href: "/animals", label: "Cadastrar primeiro lote" }}
              description="Cadastre seu primeiro lote para acompanhar dias no cocho, custo por cabeça e resultado parcial em tempo real."
              icon={LayersIcon}
              title="Nenhum lote cadastrado"
            />
          </div>
        )}
      </section>
    </div>
  )
}
