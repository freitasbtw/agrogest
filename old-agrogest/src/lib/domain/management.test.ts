import { describe, expect, it } from "vitest"

import {
  buildManagementLotRows,
  buildManagementMetrics,
} from "./management"

const lots = [
  {
    farm_id: "farm-a",
    id: "lot-a",
    initial_cost: 30000,
    initial_quantity: 10,
    name: "Lote A",
    quantity: 6,
  },
  {
    farm_id: "farm-a",
    id: "lot-b",
    initial_cost: 12000,
    initial_quantity: 4,
    name: "Lote B",
    quantity: 0,
  },
]

describe("management domain rules", () => {
  it("deriva linhas por lote preservando venda parcial por quantity_sold", () => {
    const rows = buildManagementLotRows({
      allocations: [
        { allocated_amount: 5000, expense_id: "expense-a", lot_id: "lot-a" },
      ],
      animalLosses: [{ animal_id: "animal-loss", id: "loss-a", lot_id: "lot-a" }],
      animals: [
        {
          farm_id: "farm-a",
          id: "animal-a",
          initial_cost: 3000,
          is_active: true,
          lot_id: "lot-a",
        },
      ],
      lotLosses: [{ id: "lot-loss-a", lot_id: "lot-a", quantity: 2 }],
      lots,
      sales: [
        {
          average_weight_kg: 450,
          disclassification_discount: 0,
          id: "sale-a",
          lot_id: "lot-a",
          price_per_arroba: 300,
          quantity_sold: 4,
        },
      ],
    })

    expect(rows[0]).toMatchObject({
      allocatedExpenses: 5000,
      initialQuantity: 10,
      lossCount: 2,
      lossQuantity: 3,
      quantity: 6,
      salesCount: 1,
      soldQuantity: 4,
      totalCost: 35000,
    })
    expect(rows[0].totalNetRevenue).toBeCloseTo(35413.2, 2)
    expect(rows[0].soldCost).toBe(14000)
    expect(rows[0].realizedResult).toBeCloseTo(21413.2, 2)
  })

  it("calcula metricas gerenciais com animais avulsos ativos", () => {
    const metrics = buildManagementMetrics({
      allocations: [],
      animalLosses: [],
      animals: [
        {
          farm_id: "farm-a",
          id: "animal-standalone",
          initial_cost: 1000,
          is_active: true,
          lot_id: null,
        },
      ],
      expenses: [{ amount: 700, id: "expense-a" }],
      lotLosses: [],
      lots,
      sales: [],
    })

    expect(metrics).toMatchObject({
      activeHeads: 7,
      activeLots: 1,
      expensesTotal: 700,
      lossesCount: 0,
      salesCount: 0,
    })
  })
})
