import { describe, expect, it } from "vitest"

import {
  allocateExpenseByLot,
  calculateBreakEvenPricePerArroba,
  calculateLotSaleFinancials,
  calculateRestoredLotQuantity,
  isDiscountAboveSaleRevenue,
} from "./finance"

describe("finance domain rules", () => {
  it("calcula venda de lote com arrobas, Funrural, desconto e receita liquida", () => {
    const result = calculateLotSaleFinancials({
      averageWeightKg: 450,
      disclassificationDiscount: 500,
      pricePerArroba: 300,
      quantitySold: 10,
    })

    expect(result.arrobasSold).toBe(300)
    expect(result.grossRevenue).toBe(90000)
    expect(result.funruralAmount).toBeCloseTo(1467, 2)
    expect(result.revenueAfterFunrural).toBeCloseTo(88533, 2)
    expect(result.netRevenue).toBeCloseTo(88033, 2)
  })

  it("bloqueia desconto acima da receita apos Funrural", () => {
    expect(
      isDiscountAboveSaleRevenue({
        averageWeightKg: 300,
        disclassificationDiscount: 20000,
        pricePerArroba: 200,
        quantitySold: 5,
      })
    ).toBe(true)
  })

  it("restaura saldo de lote sem ultrapassar a quantidade inicial", () => {
    expect(
      calculateRestoredLotQuantity({
        currentQuantity: 8,
        initialQuantity: 10,
        quantitySold: 5,
      })
    ).toBe(10)
  })

  it("calcula preco de break-even por arroba", () => {
    expect(
      calculateBreakEvenPricePerArroba({
        averageWeightKg: 450,
        quantitySold: 10,
        totalCost: 60000,
      })
    ).toBeCloseTo(203.31, 2)
  })

  it("rateia despesa por cabecas preservando centavos totais", () => {
    const allocations = allocateExpenseByLot({
      amount: 100,
      lots: [
        { entryWeightKg: 350, lotId: "lot-b", quantity: 1 },
        { entryWeightKg: 350, lotId: "lot-a", quantity: 2 },
      ],
      method: "cabecas",
    })

    expect(allocations).toEqual([
      { allocatedAmount: 66.67, basisValue: 2, lotId: "lot-a" },
      { allocatedAmount: 33.33, basisValue: 1, lotId: "lot-b" },
    ])
    expect(
      allocations.reduce((total, item) => total + item.allocatedAmount, 0)
    ).toBe(100)
  })

  it("rejeita lotes repetidos no rateio", () => {
    expect(() =>
      allocateExpenseByLot({
        amount: 100,
        lots: [
          { entryWeightKg: 350, lotId: "lot-a", quantity: 1 },
          { entryWeightKg: 400, lotId: "lot-a", quantity: 1 },
        ],
        method: "peso",
      })
    ).toThrow("Existem lotes repetidos no rateio.")
  })
})
