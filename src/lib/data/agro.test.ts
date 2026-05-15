import { describe, expect, it } from "vitest"

import type { AnimalLot } from "@/lib/supabase/database.types"

import { buildLotCycleData } from "./agro"

function makeLot(overrides: Partial<AnimalLot> = {}): AnimalLot {
  return {
    age_range: "13_24",
    breed_id: "breed-a",
    created_at: "2022-05-10T00:00:00.000Z",
    entry_date: "2022-05-10",
    entry_type: "compra",
    entry_weight_kg: 330,
    farm_id: null,
    gta: null,
    health_status: "saudavel",
    id: "lot-a",
    initial_cost: 30_000,
    initial_quantity: 10,
    invoice_number: null,
    name: "Lote A",
    price_per_kg: 9,
    quantity: 0,
    sex: "macho",
    species: "bovino",
    updated_at: "2022-07-09T00:00:00.000Z",
    user_id: "user-a",
    ...overrides,
  }
}

describe("dashboard lot cycles", () => {
  it("usa a data da venda para dias no cocho quando o lote foi vendido", () => {
    const [cycle] = buildLotCycleData(
      [makeLot()],
      [
        {
          average_weight_kg: 430,
          disclassification_discount: 0,
          lot_id: "lot-a",
          price_per_arroba: 300,
          quantity_sold: 10,
          sale_date: "2022-07-09",
        },
      ],
      []
    )

    expect(cycle.stage).toBe("venda")
    expect(cycle.statusLabel).toBe("Ciclo fechado")
    expect(cycle.daysOnFeed).toBe(60)
  })

  it("usa a ultima venda quando o lote foi fechado em vendas parciais", () => {
    const [cycle] = buildLotCycleData(
      [makeLot({ entry_date: "2026-01-01", initial_quantity: 10 })],
      [
        {
          average_weight_kg: 390,
          disclassification_discount: 0,
          lot_id: "lot-a",
          price_per_arroba: 300,
          quantity_sold: 4,
          sale_date: "2026-01-31",
        },
        {
          average_weight_kg: 430,
          disclassification_discount: 0,
          lot_id: "lot-a",
          price_per_arroba: 310,
          quantity_sold: 6,
          sale_date: "2026-03-01",
        },
      ],
      []
    )

    expect(cycle.stage).toBe("venda")
    expect(cycle.daysOnFeed).toBe(59)
  })
})
