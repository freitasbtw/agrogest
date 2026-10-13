"use client"

import {
  ActivityIcon,
  ArrowUpRightIcon,
  BarChart3Icon,
  BeefIcon,
  Building2Icon,
  HandshakeIcon,
  HomeIcon,
  ReceiptTextIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const kpis = [
  {
    label: "Receita do mês",
    value: "R$ 482.350",
    delta: "+12,4%",
    trend: "up" as const,
    series: [12, 18, 16, 22, 24, 28, 32, 30, 36, 38, 42, 44],
  },
  {
    label: "Custo médio / arroba",
    value: "R$ 218,40",
    delta: "−3,1%",
    trend: "down" as const,
    series: [38, 36, 34, 35, 33, 32, 31, 30, 29, 28, 28, 27],
  },
  {
    label: "Rebanho ativo",
    value: "1.284",
    delta: "+48",
    trend: "up" as const,
    series: [22, 22, 24, 23, 26, 28, 28, 30, 30, 32, 34, 34],
  },
  {
    label: "Margem por lote",
    value: "27,6%",
    delta: "+4,2pp",
    trend: "up" as const,
    series: [18, 19, 20, 21, 22, 23, 24, 25, 25, 26, 27, 28],
  },
]

const lots = [
  {
    id: "LT-218",
    farm: "Boa Vista",
    head: 184,
    cost: "R$ 218,40",
    margin: "+28,1%",
    status: "Ativo",
  },
  {
    id: "LT-211",
    farm: "Serra Verde",
    head: 142,
    cost: "R$ 226,70",
    margin: "+23,4%",
    status: "Ciclo final",
  },
  {
    id: "LT-204",
    farm: "Boa Vista",
    head: 96,
    cost: "R$ 209,10",
    margin: "+31,8%",
    status: "Pronto p/ venda",
  },
]

function Sparkline({
  data,
  trend,
}: {
  data: number[]
  trend: "up" | "down"
}) {
  const w = 110
  const h = 36
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const step = w / (data.length - 1)
  const points = data
    .map((v, i) => {
      const x = i * step
      const y = h - ((v - min) / range) * h
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")
  const last = points.split(" ").at(-1)?.split(",") ?? ["0", "0"]
  const stroke = trend === "up" ? "var(--color-success)" : "var(--color-accent)"
  const fill = trend === "up" ? "var(--color-success)" : "var(--color-accent)"

  return (
    <svg
      viewBox={`0 0 ${w} ${h + 4}`}
      width="100%"
      height="36"
      aria-hidden="true"
      className="overflow-visible"
    >
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={last[0]}
        cy={last[1]}
        r="2.5"
        fill={fill}
        stroke="white"
        strokeWidth="1.4"
      />
    </svg>
  )
}

function MainChart() {
  const series = [
    32, 36, 41, 38, 44, 48, 52, 49, 56, 60, 64, 62, 70, 74, 78,
  ]
  const cost = [22, 24, 26, 25, 28, 30, 31, 30, 33, 34, 35, 35, 37, 38, 39]
  const w = 420
  const h = 140
  const max = Math.max(...series, ...cost)
  const min = 0
  const range = max - min || 1
  const step = w / (series.length - 1)

  const toPath = (data: number[]) =>
    data
      .map((v, i) => {
        const x = i * step
        const y = h - ((v - min) / range) * h
        return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`
      })
      .join(" ")

  const area = (data: number[]) => {
    const p = data
      .map((v, i) => {
        const x = i * step
        const y = h - ((v - min) / range) * h
        return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`
      })
      .join(" ")
    return `${p} L ${w.toFixed(1)} ${h} L 0 ${h} Z`
  }

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lp-area-revenue" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="lp-area-cost" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {[0, 1, 2, 3].map((i) => (
        <line
          key={i}
          x1="0"
          x2={w}
          y1={(h / 4) * i + 0.5}
          y2={(h / 4) * i + 0.5}
          stroke="oklch(0.302 0.113 148 / 0.08)"
          strokeWidth="1"
          strokeDasharray="2 4"
        />
      ))}

      <path d={area(series)} fill="url(#lp-area-revenue)" />
      <path d={area(cost)} fill="url(#lp-area-cost)" />

      <path
        d={toPath(cost)}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      <path
        d={toPath(series)}
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {series.map((v, i) => {
        if (i !== series.length - 3) return null
        const x = i * step
        const y = h - ((v - min) / range) * h
        return (
          <g key={i}>
            <line
              x1={x}
              x2={x}
              y1={y}
              y2={h}
              stroke="var(--color-primary)"
              strokeWidth="1"
              strokeDasharray="2 3"
              opacity="0.45"
            />
            <circle
              cx={x}
              cy={y}
              r="5"
              fill="white"
              stroke="var(--color-primary)"
              strokeWidth="2"
            />
          </g>
        )
      })}
    </svg>
  )
}

type DashboardMockupProps = {
  className?: string
  compact?: boolean
}

export function DashboardMockup({ className, compact = false }: DashboardMockupProps) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-border/70 bg-card",
        "lp-card-shadow-strong",
        className,
      )}
      aria-label="Pré-visualização do painel AgroGest"
      role="img"
    >
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-border/60 bg-[#fafcfa] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff6259]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#27c93f]" />
        </div>
        <div className="hidden items-center gap-1.5 rounded-md bg-muted px-3 py-1 text-[10.5px] font-medium text-muted-foreground sm:flex">
          <SearchIcon className="size-3" aria-hidden="true" />
          app.agrogest.com.br / visão geral
        </div>
        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground">
          <span className="lp-pulse-dot size-1.5 rounded-full bg-success" />
          Tempo real
        </div>
      </div>

      <div className="grid grid-cols-[170px_1fr] sm:grid-cols-[200px_1fr]">
        {/* Sidebar */}
        <aside className="border-r border-border/60 bg-[#0c502f] p-3 text-white/90">
          <div className="flex items-center gap-2 px-2 py-1.5">
            <div className="flex size-7 items-center justify-center rounded-md bg-white/10">
              <SparklesIcon className="size-3.5 text-[#ffb07b]" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <p className="text-[11px] font-bold tracking-tight">AgroGest</p>
              <p className="text-[9.5px] text-white/55">Fazenda Boa Vista</p>
            </div>
          </div>

          <nav className="mt-4 space-y-0.5 text-[11px] font-medium">
            {[
              { icon: HomeIcon, label: "Visão geral", active: true },
              { icon: BeefIcon, label: "Rebanho" },
              { icon: Building2Icon, label: "Lotes" },
              { icon: ReceiptTextIcon, label: "Custos" },
              { icon: HandshakeIcon, label: "Vendas" },
              { icon: BarChart3Icon, label: "Indicadores" },
            ].map((item) => (
              <div
                key={item.label}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 transition",
                  item.active
                    ? "bg-white/12 text-white"
                    : "text-white/65 hover:bg-white/8",
                )}
              >
                <item.icon className="size-3.5" aria-hidden="true" />
                {item.label}
                {item.label === "Vendas" && (
                  <span className="ml-auto rounded-full bg-[#ff6f1e] px-1.5 text-[8.5px] font-bold text-white">
                    3
                  </span>
                )}
              </div>
            ))}
          </nav>

          <div className="mt-auto hidden sm:block">
            <div className="mt-6 border-t border-white/10 pt-3">
              <div className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] text-white/55">
                <SettingsIcon className="size-3.5" aria-hidden="true" />
                Configurações
              </div>
            </div>
          </div>
        </aside>

        {/* Content */}
        <div className="bg-background p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                Visão geral
              </p>
              <h3 className="mt-0.5 text-base font-bold leading-tight text-foreground sm:text-lg">
                Resultado do trimestre
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-md border border-border bg-card px-2 py-1 text-[10px] font-semibold text-muted-foreground">
                Últimos 90 dias
              </span>
              <span className="hidden items-center gap-1 rounded-md bg-primary px-2 py-1 text-[10px] font-bold text-primary-foreground sm:inline-flex">
                <ArrowUpRightIcon className="size-3" aria-hidden="true" />
                Exportar
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-border/70 bg-card p-2.5"
              >
                <p className="text-[9.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {kpi.label}
                </p>
                <div className="mt-1 flex items-baseline justify-between gap-1">
                  <p className="text-sm font-bold tracking-tight text-foreground sm:text-[15px]">
                    {kpi.value}
                  </p>
                  <span
                    className={cn(
                      "text-[10px] font-bold",
                      kpi.trend === "up" ? "text-success" : "text-accent",
                    )}
                  >
                    {kpi.delta}
                  </span>
                </div>
                <div className="mt-1.5">
                  <Sparkline data={kpi.series} trend={kpi.trend} />
                </div>
              </div>
            ))}
          </div>

          {!compact && (
            <>
              <div className="mt-3 rounded-lg border border-border/70 bg-card p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Receita × Custo
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-foreground">
                      Evolução semanal
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-semibold text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <span className="size-1.5 rounded-full bg-primary" />
                      Receita
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="size-1.5 rounded-full bg-accent" />
                      Custo
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-[120px] w-full sm:h-[140px]">
                  <MainChart />
                </div>
              </div>

              <div className="mt-3 rounded-lg border border-border/70 bg-card">
                <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Lotes em destaque
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-primary">
                    <ActivityIcon className="size-3" aria-hidden="true" />
                    3 alertas
                  </div>
                </div>
                <div className="divide-y divide-border/60">
                  {lots.map((lot) => (
                    <div
                      key={lot.id}
                      className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-3 py-2 text-[11px]"
                    >
                      <div className="font-mono text-[10px] font-bold text-muted-foreground">
                        {lot.id}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">
                          {lot.farm}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {lot.head} cab · custo {lot.cost}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="hidden rounded-full border border-border bg-muted px-2 py-0.5 text-[9.5px] font-semibold text-muted-foreground sm:inline">
                          {lot.status}
                        </span>
                        <span className="font-bold text-success">
                          {lot.margin}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Subtle highlight line at top */}
      <div className="pointer-events-none absolute inset-x-12 top-0 h-px lp-shimmer-line" />
    </div>
  )
}
