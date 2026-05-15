import type { FinancialHistoryPoint } from "@/lib/data/agro"

export type AggregatedFinancialHistoryMonth = {
  cost: number
  label: string
  loss: number
  month: string
  result: number
  revenue: number
}

export function formatMonthKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")

  return `${year}-${month}`
}

export function addMonths(month: string, amount: number): string {
  const [year, monthNumber] = month.split("-").map(Number)
  const date = new Date(year, monthNumber - 1 + amount, 1)

  return formatMonthKey(date)
}

export function formatFinancialHistoryMonth(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "2-digit",
  }).format(new Date(`${value}-01T00:00:00`))
}

function monthRange(start: string, end: string): string[] {
  const months: string[] = []

  for (let current = start; current <= end; current = addMonths(current, 1)) {
    months.push(current)
  }

  return months
}

function periodLength(period: string): number {
  const parsed = Number(period)

  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 6
}

export function aggregateFinancialHistory({
  history,
  period,
  referenceMonth = formatMonthKey(new Date()),
}: {
  history: FinancialHistoryPoint[]
  period: string
  referenceMonth?: string
}): AggregatedFinancialHistoryMonth[] {
  const sortedMonths = Array.from(new Set(history.map((point) => point.month))).sort()
  const lastHistoricalMonth = sortedMonths.at(-1)

  if (period === "all" && !lastHistoricalMonth) {
    return []
  }

  const firstMonth =
    period === "all"
      ? sortedMonths[0]
      : addMonths(referenceMonth, -(periodLength(period) - 1))
  const lastMonth = period === "all" ? lastHistoricalMonth : referenceMonth

  if (!firstMonth || !lastMonth) {
    return []
  }

  const months = monthRange(firstMonth, lastMonth)
  const valuesByMonth = new Map<string, AggregatedFinancialHistoryMonth>(
    months.map((month) => [
      month,
      {
        cost: 0,
        label: formatFinancialHistoryMonth(month),
        loss: 0,
        month,
        result: 0,
        revenue: 0,
      },
    ])
  )

  for (const point of history) {
    if (point.month < firstMonth || point.month > lastMonth) {
      continue
    }

    const current = valuesByMonth.get(point.month)

    if (!current) continue

    current.cost += point.cost
    current.loss += point.loss
    current.revenue += point.revenue
    current.result = current.revenue - current.cost - current.loss
  }

  return Array.from(valuesByMonth.values())
}
