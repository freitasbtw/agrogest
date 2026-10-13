import { describe, expect, it } from "vitest"

import type { FinancialHistoryPoint } from "@/lib/data/agro"

import {
  aggregateFinancialHistory,
  buildFinancialHistoryChartData,
} from "./financial-history"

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
  it("ancora os ultimos meses no mes atual e ignora movimento antigo fora da janela", () => {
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

    expect(months.map((month) => month.month)).toEqual([])
    expect(months.reduce((total, month) => total + month.revenue, 0)).toBe(0)
    expect(months.reduce((total, month) => total + month.cost, 0)).toBe(0)
  })

  it("remove meses sem movimento dentro da janela atual", () => {
    const months = aggregateFinancialHistory({
      history: [
        makePoint({ month: "2026-03", cost: 500, result: -500 }),
        makePoint({ month: "2026-05", revenue: 1_200, result: 1_200 }),
      ],
      period: "6",
      referenceMonth: "2026-05",
    })

    expect(months).toMatchObject([
      { month: "2026-03", revenue: 0, cost: 500, loss: 0, result: -500 },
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
      "2023-05",
    ])
  })
})

describe("buildFinancialHistoryChartData", () => {
  it("plota custos e perdas para baixo e mantem resultado acumulado", () => {
    const chartData = buildFinancialHistoryChartData([
      {
        cost: 100,
        label: "jan. de 26",
        loss: 20,
        month: "2026-01",
        result: -120,
        revenue: 0,
      },
      {
        cost: 30,
        label: "fev. de 26",
        loss: 0,
        month: "2026-02",
        result: 170,
        revenue: 200,
      },
      {
        cost: 0,
        label: "mar. de 26",
        loss: 10,
        month: "2026-03",
        result: -10,
        revenue: 0,
      },
    ])

    expect(chartData).toMatchObject([
      { month: "2026-01", cost: -100, loss: -20, result: -120 },
      { month: "2026-02", cost: -30, loss: 0, result: 50 },
      { month: "2026-03", cost: 0, loss: -10, result: 40 },
    ])
  })
})
