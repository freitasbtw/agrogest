import { describe, expect, it } from "vitest"

import {
  allocateExpenseByLot,
  buildLotCostPerArrobaSummaries,
  buildLotGmdSummaries,
  buildLotMarginSummaries,
  buildLotRiskSummaries,
  buildProjectedCashFlow,
  buildFeedingSaleSensitivity,
  buildLotBenchmarkRows,
  calculateBreakEvenPricePerArroba,
  calculateLotSaleFinancials,
  calculateRestoredLotQuantity,
  defaultGmdProjection,
  isDiscountAboveSaleRevenue,
  simulateFeedingSaleScenario,
} from "./finance"

describe("finance domain rules", () => {
  it("define GMD padrao para projecoes iniciais de novilha Nelore a pasto", () => {
    expect(defaultGmdProjection).toMatchObject({
      breed: "Nelore",
      category: "Femea / Novilha",
      dailyGainKg: 0.6,
      system: "Brasil a pasto com proteico 0,30",
    })
  })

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

  it("consolida margem projetada por lote com custo, despesas, vendas e referencia", () => {
    const [summary] = buildLotMarginSummaries({
      expenseAllocations: [{ allocatedAmount: 5_000, lotId: "lot-a" }],
      lots: [
        {
          ageRange: "13_24",
          entryWeightKg: 330,
          id: "lot-a",
          initialCost: 40_000,
          initialQuantity: 10,
          name: "Lote A",
          quantity: 6,
          sex: "macho",
          species: "bovino",
        },
      ],
      references: [
        {
          ageRange: "13_24",
          pricePerArroba: 300,
          sex: "macho",
          species: "bovino",
        },
      ],
      sales: [
        {
          averageWeightKg: 450,
          disclassificationDiscount: 0,
          lotId: "lot-a",
          pricePerArroba: 320,
          quantitySold: 4,
          saleDate: "2026-05-01",
        },
      ],
    })

    expect(summary.totalCost).toBe(45_000)
    expect(summary.soldQuantity).toBe(4)
    expect(summary.realizedRevenue).toBeCloseTo(37_774.08, 2)
    expect(summary.estimatedPricePerArroba).toBe(320)
    expect(summary.priceSource).toBe("historico_lote")
    expect(summary.projectedRevenue).toBeCloseTo(94_435.2, 2)
    expect(summary.projectedMargin).toBeCloseTo(49_435.2, 2)
    expect(summary.status).toBe("lucro")
  })

  it("marca lote ativo sem preco como sem referencia de margem", () => {
    const [summary] = buildLotMarginSummaries({
      expenseAllocations: [],
      lots: [
        {
          entryWeightKg: 300,
          id: "lot-b",
          initialCost: 10_000,
          initialQuantity: 5,
          name: "Lote B",
          quantity: 5,
        },
      ],
      sales: [],
    })

    expect(summary.estimatedPricePerArroba).toBeNull()
    expect(summary.priceSource).toBe("sem_referencia")
    expect(summary.status).toBe("sem_preco")
  })

  it("calcula GMD real contra meta usando peso vivo da ultima venda do lote", () => {
    const [summary] = buildLotGmdSummaries({
      lots: [
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          id: "lot-a",
          initialQuantity: 10,
          name: "Lote A",
          quantity: 0,
        },
      ],
      sales: [
        {
          averageWeightKg: 426,
          liveWeightKg: 426,
          lotId: "lot-a",
          quantitySold: 10,
          saleDate: "2026-04-01",
        },
      ],
      targetDailyGainKg: 1.2,
    })

    expect(summary.daysObserved).toBe(90)
    expect(summary.actualDailyGainKg).toBe(1.4)
    expect(summary.targetWeightKg).toBe(408)
    expect(summary.deviationKg).toBe(18)
    expect(summary.status).toBe("acima_meta")
  })

  it("nao calcula GMD real com peso morto de venda sem peso vivo", () => {
    const [summary] = buildLotGmdSummaries({
      lots: [
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          id: "lot-a",
          initialQuantity: 10,
          name: "Lote A",
          quantity: 0,
        },
      ],
      sales: [
        {
          averageWeightKg: 210,
          lotId: "lot-a",
          quantitySold: 10,
          saleDate: "2026-04-01",
        },
      ],
      targetDailyGainKg: 1.2,
    })

    expect(summary.daysObserved).toBe(90)
    expect(summary.actualDailyGainKg).toBeNull()
    expect(summary.observedWeightKg).toBe(300)
    expect(summary.status).toBe("historico_parcial")
  })

  it("mantem lote ativo contando ate hoje quando houve apenas venda parcial", () => {
    const [summary] = buildLotGmdSummaries({
      lots: [
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          id: "lot-a",
          initialQuantity: 10,
          name: "Lote A",
          quantity: 9,
        },
      ],
      sales: [
        {
          averageWeightKg: 330,
          liveWeightKg: 330,
          lotId: "lot-a",
          quantitySold: 1,
          saleDate: "2026-01-02",
        },
      ],
      targetDailyGainKg: 1.2,
      today: new Date("2026-02-01T00:00:00"),
    })

    expect(summary.daysObserved).toBe(31)
    expect(summary.actualDailyGainKg).toBeNull()
    expect(summary.observedWeightKg).toBe(300)
    expect(summary.status).toBe("historico_parcial")
  })

  it("marca GMD sem venda como historico parcial", () => {
    const [summary] = buildLotGmdSummaries({
      lots: [
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          id: "lot-b",
          initialQuantity: 10,
          name: "Lote B",
          quantity: 10,
        },
      ],
      sales: [],
      targetDailyGainKg: 1.2,
      today: new Date("2026-02-01T00:00:00"),
    })

    expect(summary.actualDailyGainKg).toBeNull()
    expect(summary.observedWeightKg).toBe(300)
    expect(summary.targetWeightKg).toBe(337.2)
    expect(summary.status).toBe("historico_parcial")
  })

  it("calcula custo por arroba produzida e serie semanal", () => {
    const [summary] = buildLotCostPerArrobaSummaries({
      expenseAllocations: [
        {
          allocatedAmount: 3_000,
          expenseDate: "2026-01-15",
          lotId: "lot-a",
        },
      ],
      lots: [
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          id: "lot-a",
          initialCost: 30_000,
          initialQuantity: 10,
          name: "Lote A",
        },
      ],
      sales: [],
      targetCostPerArroba: 1_200,
      targetDailyGainKg: 1.2,
      today: new Date("2026-02-01T00:00:00"),
    })

    expect(summary.producedArrobas).toBe(24.8)
    expect(summary.totalCost).toBe(33_000)
    expect(summary.costPerProducedArroba).toBeCloseTo(1_330.65, 2)
    expect(summary.status).toBe("acima_meta")
    expect(summary.weeklySeries.length).toBeGreaterThan(3)
  })

  it("usa peso medio da ultima venda no custo por arroba quando existir", () => {
    const [summary] = buildLotCostPerArrobaSummaries({
      expenseAllocations: [],
      lots: [
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          id: "lot-b",
          initialCost: 30_000,
          initialQuantity: 10,
          name: "Lote B",
        },
      ],
      sales: [
        {
          averageWeightKg: 390,
          lotId: "lot-b",
          saleDate: "2026-03-01",
        },
      ],
      targetCostPerArroba: 600,
      targetDailyGainKg: 1.2,
    })

    expect(summary.observedWeightKg).toBe(390)
    expect(summary.producedArrobas).toBe(60)
    expect(summary.costPerProducedArroba).toBe(500)
    expect(summary.status).toBe("dentro_meta")
  })

  it("projeta fluxo de caixa semanal com saidas e entrada de venda", () => {
    const projection = buildProjectedCashFlow({
      costs: {
        feedPerHead: 20,
        handlingPerHead: 5,
        healthPerHead: 3,
        operatingPerHead: 2,
      },
      lots: [
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          farmId: "farm-a",
          id: "lot-a",
          name: "Lote A",
          quantity: 10,
        },
      ],
      pricePerArroba: 300,
      saleWeek: 2,
      targetDailyGainKg: 1,
      today: new Date("2026-02-01T00:00:00"),
      weeks: 3,
    })

    expect(projection).toHaveLength(3)
    expect(projection[0].totalOutflow).toBe(300)
    expect(projection[0].inflow).toBe(0)
    expect(projection[1].inflow).toBeGreaterThan(0)
    expect(projection[1].cumulativeBalance).toBeGreaterThan(0)
  })

  it("filtra projecao de fluxo de caixa por fazenda e lote", () => {
    const projection = buildProjectedCashFlow({
      costs: {
        feedPerHead: 10,
        handlingPerHead: 0,
        healthPerHead: 0,
        operatingPerHead: 0,
      },
      farmId: "farm-a",
      lotId: "lot-a",
      lots: [
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          farmId: "farm-a",
          id: "lot-a",
          name: "Lote A",
          quantity: 5,
        },
        {
          entryDate: "2026-01-01",
          entryWeightKg: 300,
          farmId: "farm-b",
          id: "lot-b",
          name: "Lote B",
          quantity: 20,
        },
      ],
      pricePerArroba: 300,
      saleWeek: 1,
      targetDailyGainKg: 1,
      today: new Date("2026-02-01T00:00:00"),
      weeks: 1,
    })

    expect(projection[0].lotCount).toBe(1)
    expect(projection[0].totalOutflow).toBe(50)
  })

  it("simula compra e venda com lucro, margem e break-even", () => {
    const result = simulateFeedingSaleScenario({
      daysOnFeed: 100,
      initialWeightKg: 300,
      purchasePricePerKg: 10,
      quantity: 10,
      salePricePerArroba: 300,
      targetDailyGainKg: 1.2,
      weeklyCostPerHead: 35,
    })

    expect(result.finalWeightKg).toBe(420)
    expect(result.purchaseCost).toBe(30_000)
    expect(result.operatingCost).toBe(5_000)
    expect(result.netRevenue).toBeCloseTo(82_630.8, 2)
    expect(result.profit).toBeCloseTo(47_630.8, 2)
    expect(result.breakEvenPricePerArroba).toBeCloseTo(127.07, 2)
  })

  it("gera grade de sensibilidade de preco e GMD", () => {
    const cells = buildFeedingSaleSensitivity({
      input: {
        daysOnFeed: 100,
        initialWeightKg: 300,
        purchasePricePerKg: 10,
        quantity: 10,
        salePricePerArroba: 300,
        targetDailyGainKg: 1.2,
        weeklyCostPerHead: 35,
      },
    })

    expect(cells).toHaveLength(25)
    expect(cells.some((cell) => cell.profit > 0)).toBe(true)
  })

  it("classifica risco financeiro e zootecnico por lote", () => {
    const [risk] = buildLotRiskSummaries({
      lots: [
        {
          actualDailyGainKg: 0.8,
          costPerProducedArroba: 390,
          currentQuantity: 90,
          initialQuantity: 100,
          lotId: "lot-a",
          marginPercent: -0.1,
          name: "Lote A",
          projectedMargin: -5_000,
          targetCostPerArroba: 300,
          targetDailyGainKg: 1.2,
          totalLosses: 6,
        },
      ],
      thresholds: {
        marginWarningPercent: 0.1,
        mortalityRedPercent: 0.05,
        mortalityYellowPercent: 0.02,
      },
    })

    expect(risk.severity).toBe("vermelho")
    expect(risk.alerts.some((alert) => alert.category === "financeiro")).toBe(
      true
    )
    expect(risk.alerts.some((alert) => alert.category === "zootecnico")).toBe(
      true
    )
  })

  it("mantem lote sem alertas como verde", () => {
    const [risk] = buildLotRiskSummaries({
      lots: [
        {
          actualDailyGainKg: 1.25,
          costPerProducedArroba: 280,
          currentQuantity: 100,
          initialQuantity: 100,
          lotId: "lot-b",
          marginPercent: 0.2,
          name: "Lote B",
          projectedMargin: 20_000,
          targetCostPerArroba: 300,
          targetDailyGainKg: 1.2,
          totalLosses: 0,
        },
      ],
      thresholds: {
        marginWarningPercent: 0.1,
        mortalityRedPercent: 0.05,
        mortalityYellowPercent: 0.02,
      },
    })

    expect(risk.severity).toBe("verde")
    expect(risk.alerts).toHaveLength(0)
  })

  it("ranqueia lotes por margem, custo por arroba e GMD", () => {
    const rows = buildLotBenchmarkRows({
      costs: [
        {
          costPerProducedArroba: 280,
          daysObserved: 30,
          lotId: "lot-a",
          name: "Lote A",
          observedWeightKg: 350,
          producedArrobas: 20,
          status: "dentro_meta",
          targetCostPerArroba: 300,
          totalCost: 5_600,
          weeklySeries: [],
        },
        {
          costPerProducedArroba: 340,
          daysObserved: 30,
          lotId: "lot-b",
          name: "Lote B",
          observedWeightKg: 350,
          producedArrobas: 20,
          status: "acima_meta",
          targetCostPerArroba: 300,
          totalCost: 6_800,
          weeklySeries: [],
        },
      ],
      gmds: [
        {
          actualDailyGainKg: 1.3,
          daysObserved: 30,
          deviationKg: 3,
          entryWeightKg: 300,
          lotId: "lot-a",
          name: "Lote A",
          observedWeightKg: 339,
          status: "acima_meta",
          targetDailyGainKg: 1.2,
          targetWeightKg: 336,
        },
        {
          actualDailyGainKg: 1,
          daysObserved: 30,
          deviationKg: -6,
          entryWeightKg: 300,
          lotId: "lot-b",
          name: "Lote B",
          observedWeightKg: 330,
          status: "abaixo_meta",
          targetDailyGainKg: 1.2,
          targetWeightKg: 336,
        },
      ],
      lots: [
        {
          currentQuantity: 10,
          entryDate: "2026-01-01",
          farmId: "farm-a",
          farmName: "Fazenda A",
          id: "lot-a",
          name: "Lote A",
        },
        {
          currentQuantity: 0,
          entryDate: "2025-01-01",
          farmId: "farm-a",
          farmName: "Fazenda A",
          id: "lot-b",
          name: "Lote B",
        },
      ],
      margins: [
        {
          allocatedExpenses: 0,
          breakEvenPricePerArroba: 200,
          costPerActiveHead: 100,
          currentQuantity: 10,
          estimatedPricePerArroba: 300,
          expectedArrobas: 100,
          initialCost: 10_000,
          initialQuantity: 10,
          lotId: "lot-a",
          marginPercent: 0.2,
          name: "Lote A",
          priceSource: "referencia_geral",
          projectedMargin: 20_000,
          projectedRemainingRevenue: 30_000,
          projectedRevenue: 30_000,
          realizedRevenue: 0,
          soldQuantity: 0,
          status: "lucro",
          totalCost: 10_000,
        },
        {
          allocatedExpenses: 0,
          breakEvenPricePerArroba: 200,
          costPerActiveHead: 100,
          currentQuantity: 0,
          estimatedPricePerArroba: 300,
          expectedArrobas: 100,
          initialCost: 10_000,
          initialQuantity: 10,
          lotId: "lot-b",
          marginPercent: 0.1,
          name: "Lote B",
          priceSource: "referencia_geral",
          projectedMargin: 5_000,
          projectedRemainingRevenue: 0,
          projectedRevenue: 15_000,
          realizedRevenue: 15_000,
          soldQuantity: 10,
          status: "lucro",
          totalCost: 10_000,
        },
      ],
    })

    expect(rows[0].lotId).toBe("lot-a")
    expect(rows[0].rankMargin).toBe(1)
    expect(rows[0].rankCost).toBe(1)
    expect(rows[0].rankGmd).toBe(1)
    expect(rows[1].cycleStatus).toBe("historico")
  })
})
