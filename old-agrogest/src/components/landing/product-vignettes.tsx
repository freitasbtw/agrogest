"use client"

import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  BeefIcon,
  CalendarIcon,
  CheckCircle2Icon,
  CircleDollarSignIcon,
  ReceiptTextIcon,
  ScaleIcon,
  TrendingUpIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

export function VignetteLots({ className }: { className?: string }) {
  const items = [
    {
      id: "LT-218",
      name: "Boa Vista · Pasto 4",
      head: 184,
      stage: "Engorda",
      progress: 72,
      tone: "primary" as const,
    },
    {
      id: "LT-211",
      name: "Serra Verde · Curral",
      head: 142,
      stage: "Ciclo final",
      progress: 91,
      tone: "accent" as const,
    },
    {
      id: "LT-204",
      name: "Boa Vista · Pasto 2",
      head: 96,
      stage: "Cria",
      progress: 36,
      tone: "muted" as const,
    },
  ]

  return (
    <div className={cn("space-y-2.5", className)}>
      {items.map((lot) => (
        <div
          key={lot.id}
          className="rounded-xl border border-border/70 bg-card p-3 transition lp-card-shadow hover:-translate-y-0.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BeefIcon className="size-4" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <p className="text-[10px] font-mono font-bold text-muted-foreground">
                  {lot.id}
                </p>
                <p className="text-[13px] font-semibold text-foreground">
                  {lot.name}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Cabeças
              </p>
              <p className="text-sm font-bold text-foreground">{lot.head}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-700",
                    lot.tone === "primary" && "bg-primary",
                    lot.tone === "accent" && "bg-accent",
                    lot.tone === "muted" && "bg-foreground/40",
                  )}
                  style={{ width: `${lot.progress}%` }}
                />
              </div>
            </div>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              {lot.stage}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

export function VignetteCosts({ className }: { className?: string }) {
  const rows = [
    { label: "Ração", value: "R$ 12.480", tone: "neutral" as const },
    { label: "Sal mineral", value: "R$ 2.140", tone: "neutral" as const },
    { label: "Vacinação", value: "R$ 3.620", tone: "neutral" as const },
    { label: "Frete", value: "R$ 1.850", tone: "neutral" as const },
  ]

  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-card lp-card-shadow",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <ReceiptTextIcon className="size-3.5" aria-hidden="true" />
          </div>
          <p className="text-[13px] font-semibold text-foreground">
            Custos · Lote LT-218
          </p>
        </div>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
          Outubro
        </span>
      </div>
      <ul className="divide-y divide-border/60">
        {rows.map((r) => (
          <li
            key={r.label}
            className="flex items-center justify-between px-4 py-2.5 text-[12.5px]"
          >
            <span className="text-foreground">{r.label}</span>
            <span className="font-mono font-semibold text-foreground">
              {r.value}
            </span>
          </li>
        ))}
        <li className="flex items-center justify-between bg-muted/60 px-4 py-3 text-[12.5px]">
          <span className="font-semibold text-foreground">Total</span>
          <span className="font-mono text-sm font-bold text-foreground">
            R$ 20.090
          </span>
        </li>
      </ul>
    </div>
  )
}

export function VignetteIndicator({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-card p-4 lp-card-shadow",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <ScaleIcon className="size-3.5" aria-hidden="true" />
          </div>
          <p className="text-[12.5px] font-semibold text-foreground">
            GMD por lote
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[10px] font-bold text-success">
          <TrendingUpIcon className="size-3" aria-hidden="true" />
          +8,2%
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        {[42, 48, 55, 52, 60, 64, 71, 68, 76, 82].map((h, i) => (
          <div
            key={i}
            className="w-2 flex-1 rounded-t-sm bg-primary/80 transition-all duration-500"
            style={{
              height: `${h}px`,
              opacity: 0.35 + (i / 10) * 0.65,
            }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[9.5px] font-medium text-muted-foreground">
        <span>S1</span>
        <span>S5</span>
        <span>S10</span>
      </div>
    </div>
  )
}

export function VignetteSale({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-card p-4 lp-card-shadow",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Venda registrada
          </p>
          <p className="mt-0.5 text-sm font-bold text-foreground">
            Frigorífico Sul · LT-204
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[10px] font-bold text-success">
          <CheckCircle2Icon className="size-3" aria-hidden="true" />
          Liquidado
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-border/60 pt-3">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Cabeças
          </dt>
          <dd className="mt-0.5 font-mono text-sm font-bold text-foreground">
            96
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            R$ / @
          </dt>
          <dd className="mt-0.5 font-mono text-sm font-bold text-foreground">
            312,40
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Margem
          </dt>
          <dd className="mt-0.5 inline-flex items-center gap-0.5 font-mono text-sm font-bold text-success">
            <ArrowUpRightIcon className="size-3" aria-hidden="true" />
            31,8%
          </dd>
        </div>
      </dl>
    </div>
  )
}

export function VignetteCashflow({ className }: { className?: string }) {
  const events = [
    { day: 4, label: "Folha", value: "−R$ 8.200", tone: "out" as const },
    { day: 7, label: "Venda LT-202", value: "+R$ 184.500", tone: "in" as const },
    { day: 12, label: "Ração", value: "−R$ 12.480", tone: "out" as const },
    { day: 20, label: "Venda LT-204", value: "+R$ 298.000", tone: "in" as const },
  ]

  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-card lp-card-shadow",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <CalendarIcon className="size-3.5" aria-hidden="true" />
          </div>
          <p className="text-[13px] font-semibold text-foreground">
            Fluxo de caixa projetado
          </p>
        </div>
        <span className="font-mono text-[11px] font-bold text-success">
          +R$ 461.820
        </span>
      </div>
      <ul className="divide-y divide-border/60">
        {events.map((e) => (
          <li
            key={`${e.day}-${e.label}`}
            className="flex items-center gap-3 px-4 py-2.5"
          >
            <div className="flex size-8 flex-col items-center justify-center rounded-md bg-muted text-foreground">
              <span className="text-[9px] font-semibold uppercase text-muted-foreground">
                Nov
              </span>
              <span className="text-[11px] font-bold leading-none">
                {e.day}
              </span>
            </div>
            <p className="flex-1 text-[12.5px] font-semibold text-foreground">
              {e.label}
            </p>
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-mono text-[12px] font-bold",
                e.tone === "in" ? "text-success" : "text-accent",
              )}
            >
              {e.tone === "in" ? (
                <ArrowUpRightIcon className="size-3" aria-hidden="true" />
              ) : (
                <ArrowDownRightIcon className="size-3" aria-hidden="true" />
              )}
              {e.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function VignetteResult({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-card p-4 lp-card-shadow",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Resultado do lote
        </p>
        <span className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] font-semibold text-primary">
          LT-218 · 184 cab
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-muted/60 p-2">
          <p className="text-[9.5px] font-semibold uppercase text-muted-foreground">
            Receita
          </p>
          <p className="mt-0.5 font-mono text-[13px] font-bold text-foreground">
            R$ 482k
          </p>
        </div>
        <div className="rounded-lg bg-muted/60 p-2">
          <p className="text-[9.5px] font-semibold uppercase text-muted-foreground">
            Custo
          </p>
          <p className="mt-0.5 font-mono text-[13px] font-bold text-foreground">
            R$ 349k
          </p>
        </div>
        <div className="rounded-lg bg-primary p-2 text-primary-foreground">
          <p className="text-[9.5px] font-semibold uppercase opacity-80">
            Lucro
          </p>
          <p className="mt-0.5 font-mono text-[13px] font-bold">R$ 133k</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-lg border border-border/70 bg-background/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <CircleDollarSignIcon className="size-4 text-primary" aria-hidden="true" />
          <p className="text-[11.5px] font-semibold text-foreground">
            Margem efetiva
          </p>
        </div>
        <p className="font-mono text-sm font-bold text-success">27,6%</p>
      </div>
    </div>
  )
}
