import { describe, expect, it } from "vitest"

import {
  filterAnimalsByFarm,
  filterExpenseDataByFarm,
  filterLossesDataByFarm,
  filterLotsByFarm,
  filterSalesByFarm,
  resolveFarmViewId,
} from "./farm-view"

const farms = [{ id: "farm-a" }, { id: "farm-b" }]
const lots = [
  { farm_id: "farm-a", id: "lot-a" },
  { farm_id: "farm-b", id: "lot-b" },
  { farm_id: null, id: "lot-none" },
]
const animals = [
  { farm_id: "farm-a", id: "animal-a", lot_id: null },
  { farm_id: null, id: "animal-lot-a", lot_id: "lot-a" },
  { farm_id: "farm-b", id: "animal-b", lot_id: null },
]

describe("farm view helpers", () => {
  it("valida o farmId apenas contra fazendas acessiveis", () => {
    expect(resolveFarmViewId({ farmId: "farm-a" }, farms)).toBe("farm-a")
    expect(resolveFarmViewId({ farmId: "missing" }, farms)).toBeNull()
    expect(resolveFarmViewId({}, farms)).toBeNull()
  })

  it("filtra lotes e animais pela fazenda selecionada", () => {
    expect(filterLotsByFarm(lots, "farm-a").map((lot) => lot.id)).toEqual([
      "lot-a",
    ])
    expect(
      filterAnimalsByFarm(animals, lots, "farm-a").map((animal) => animal.id)
    ).toEqual(["animal-a", "animal-lot-a"])
  })

  it("mantem somente despesas, vendas e baixas ligadas aos lotes da fazenda", () => {
    const expenseData = filterExpenseDataByFarm(
      {
        allocations: [
          { expense_id: "expense-a", lot_id: "lot-a" },
          { expense_id: "expense-b", lot_id: "lot-b" },
        ],
        expenses: [{ id: "expense-a" }, { id: "expense-b" }],
      },
      lots,
      "farm-a"
    )
    const sales = filterSalesByFarm(
      [{ id: "sale-a", lot_id: "lot-a" }, { id: "sale-b", lot_id: "lot-b" }],
      lots,
      "farm-a"
    )
    const losses = filterLossesDataByFarm(
      {
        animalLosses: [
          { animal_id: "animal-a", lot_id: null },
          { animal_id: null, lot_id: "lot-b" },
        ],
        lotLosses: [{ lot_id: "lot-a" }, { lot_id: "lot-b" }],
      },
      lots,
      animals,
      "farm-a"
    )

    expect(expenseData.allocations).toEqual([
      { expense_id: "expense-a", lot_id: "lot-a" },
    ])
    expect(expenseData.expenses).toEqual([{ id: "expense-a" }])
    expect(sales).toEqual([{ id: "sale-a", lot_id: "lot-a" }])
    expect(losses).toEqual({
      animalLosses: [{ animal_id: "animal-a", lot_id: null }],
      lotLosses: [{ lot_id: "lot-a" }],
    })
  })
})
