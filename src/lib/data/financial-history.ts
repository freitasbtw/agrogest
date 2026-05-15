import type { FinancialHistoryPoint } from "@/lib/data/agro"

export type AggregatedFinancialHistoryMonth = {
  cost: number
  label: string
  loss: number
  month: string
  result: number
  revenue: number
}

export type FinancialHistoryChartMonth = AggregatedFinancialHistoryMonth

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
  if (history.length === 0) {
    return []
  }

  const sortedMonths = Array.from(new Set(history.map((point) => point.month))).sort()
  const firstMonth =
    period === "all"
      ? sortedMonths[0]
      : addMonths(referenceMonth, -(periodLength(period) - 1))
  const lastMonth = period === "all" ? sortedMonths.at(-1) : referenceMonth

  if (!firstMonth || !lastMonth) {
    return []
  }

  const valuesByMonth = new Map<string, AggregatedFinancialHistoryMonth>()

  for (const point of history) {
    if (point.month < firstMonth || point.month > lastMonth) {
      continue
    }

    const current =
      valuesByMonth.get(point.month) ??
      ({
        cost: 0,
        label: formatFinancialHistoryMonth(point.month),
        loss: 0,
        month: point.month,
        result: 0,
        revenue: 0,
      } satisfies AggregatedFinancialHistoryMonth)

    current.cost += point.cost
    current.loss += point.loss
    current.revenue += point.revenue
    current.result = current.revenue - current.cost - current.loss
    valuesByMonth.set(point.month, current)
  }

  return Array.from(valuesByMonth.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  )
}

function negativeChartValue(value: number): number {
  return value === 0 ? 0 : -value
}

export function buildFinancialHistoryChartData(
  months: AggregatedFinancialHistoryMonth[]
): FinancialHistoryChartMonth[] {
  let accumulatedResult = 0

  return months.map((month) => {
    accumulatedResult += month.revenue - month.cost - month.loss

    return {
      ...month,
      cost: negativeChartValue(month.cost),
      loss: negativeChartValue(month.loss),
      result: accumulatedResult,
    }
  })
}
