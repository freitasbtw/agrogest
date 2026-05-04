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
    <div className="relative overflow-hidden rounded-xl bg-primary px-6 py-5 text-primary-foreground">
      <div className="pointer-events-none absolute -right-8 -top-8 size-44 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-4 right-24 size-24 rounded-full bg-white/5" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
            <Icon aria-hidden="true" className="size-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold">{title}</h1>
            <p className="text-sm text-primary-foreground/70">{description}</p>
          </div>
        </div>

        {stats && stats.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col items-center rounded-lg bg-white/10 px-4 py-2"
              >
                <span className="font-heading text-xl font-bold tabular-nums">
                  {typeof stat.value === "number"
                    ? new Intl.NumberFormat("pt-BR").format(stat.value)
                    : stat.value}
                </span>
                <span className="text-xs text-primary-foreground/60">{stat.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
