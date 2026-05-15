import { describe, expect, it } from "vitest"

import type { FinancialHistoryPoint } from "@/lib/data/agro"

import { aggregateFinancialHistory } from "./financial-history"

function makePoint(
  overrides: Partial<FinancialHistoryPoint> = {}
): FinancialHistoryPoint {
  return {
    cost: 0,
    farmId: null,
    loss: 0,
    lotId: null,
    month: "2026-05",
    result: 0,
    revenue: 0,
    ...overrides,
  }
}

describe("aggregateFinancialHistory", () => {
  it("ancora os ultimos meses no mes atual, nao no ultimo movimento antigo", () => {
    const months = aggregateFinancialHistory({
      history: [
        makePoint({
          month: "2022-12",
          cost: 13_000,
          result: -13_000,
        }),
        makePoint({
          month: "2023-05",
          result: 429_987,
          revenue: 429_987,
        }),
      ],
      period: "6",
      referenceMonth: "2026-05",
    })

    expect(months.map((month) => month.month)).toEqual([
      "2025-12",
      "2026-01",
      "2026-02",
      "2026-03",
      "2026-04",
      "2026-05",
    ])
    expect(months.reduce((total, month) => total + month.revenue, 0)).toBe(0)
    expect(months.reduce((total, month) => total + month.cost, 0)).toBe(0)
  })

  it("preenche meses sem movimento dentro da janela atual", () => {
    const months = aggregateFinancialHistory({
      history: [
        makePoint({ month: "2026-03", cost: 500, result: -500 }),
        makePoint({ month: "2026-05", revenue: 1_200, result: 1_200 }),
      ],
      period: "6",
      referenceMonth: "2026-05",
    })

    expect(months).toMatchObject([
      { month: "2025-12", revenue: 0, cost: 0, loss: 0, result: 0 },
      { month: "2026-01", revenue: 0, cost: 0, loss: 0, result: 0 },
      { month: "2026-02", revenue: 0, cost: 0, loss: 0, result: 0 },
      { month: "2026-03", revenue: 0, cost: 500, loss: 0, result: -500 },
      { month: "2026-04", revenue: 0, cost: 0, loss: 0, result: 0 },
      { month: "2026-05", revenue: 1_200, cost: 0, loss: 0, result: 1_200 },
    ])
  })

  it("mantem todo o historico quando o periodo e completo", () => {
    const months = aggregateFinancialHistory({
      history: [
        makePoint({ month: "2022-12", cost: 13_000, result: -13_000 }),
        makePoint({ month: "2023-05", revenue: 429_987, result: 429_987 }),
      ],
      period: "all",
      referenceMonth: "2026-05",
    })

    expect(months.map((month) => month.month)).toEqual([
      "2022-12",
      "2023-01",
      "2023-02",
      "2023-03",
      "2023-04",
      "2023-05",
    ])
  })
})
