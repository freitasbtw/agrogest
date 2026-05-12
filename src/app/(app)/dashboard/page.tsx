import {
  BeefIcon,
  ClockIcon,
  DollarSignIcon,
  FlagIcon,
} from "lucide-react"

import { DashboardOnboarding } from "@/components/onboarding/dashboard-onboarding"
import { SetupNotice } from "@/components/setup-notice"
import { Badge } from "@/components/ui/badge"
import { animalSpeciesLabels } from "@/lib/schemas/agro"
import {
  getDashboardData,
  type DashboardLotCycleStage,
} from "@/lib/data/agro"
import { getOnboardingState } from "@/lib/data/onboarding"

function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    style: "currency",
  }).format(value)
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
  const [result, onboardingResult] = await Promise.all([
    getDashboardData(),
    getOnboardingState(),
  ])
  const { lotCycles } = result.data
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
      {onboardingResult.error && <SetupNotice message={onboardingResult.error} />}
      <DashboardOnboarding state={onboardingResult.data} />

      <section className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-xl font-semibold">
              Ciclos por lote
            </h1>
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
                    <h2 className="truncate font-heading text-base font-semibold">
                      {cycle.name}
                    </h2>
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
      </section>
    </div>
  )
}
