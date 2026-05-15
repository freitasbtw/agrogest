import type { LucideIcon } from "lucide-react"

type PageHeaderStat = {
  label: string
  value: number | string
}

type PageHeaderProps = {
  description: string
  icon: LucideIcon
  stats?: PageHeaderStat[]
  title: string
  variant?: "danger" | "default" | "financial"
}

export function PageHeader({
  description,
  icon: Icon,
  stats,
  title,
}: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-card text-primary shadow-sm">
          <Icon aria-hidden="true" className="size-6" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      {stats && stats.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col rounded-xl border bg-card px-4 py-2 shadow-sm"
            >
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </span>
              <span className="font-heading text-lg font-semibold tracking-tight text-foreground tabular-nums">
                {typeof stat.value === "number"
                  ? new Intl.NumberFormat("pt-BR").format(stat.value)
                  : stat.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
