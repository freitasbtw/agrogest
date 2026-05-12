import { describe, expect, it } from "vitest"

import {
  animalInputSchema,
  expenseInputSchema,
  expenseUpdateSchema,
  farmInputSchema,
  funruralRates,
} from "@/lib/schemas/agro"

describe("agro schemas", () => {
  it("validates farm input with expected constraints", () => {
    const parsed = farmInputSchema.safeParse({
      area_hectares: 125.5,
      culture_type: "soja",
      location: "Sao Paulo",
      name: "Fazenda Nova",
    })
    expect(parsed.success).toBe(true)

    const invalid = farmInputSchema.safeParse({
      area_hectares: -1,
      culture_type: "invalido",
      location: "A",
      name: "",
    })
    expect(invalid.success).toBe(false)
  })

  it("validates animal input required fields and formats", () => {
    const valid = animalInputSchema.safeParse({
      age_range: "13_24",
      breed_id: "3d968468-c589-4c65-a097-9a3b52e32f4f",
      dia: null,
      entry_date: "2026-05-01",
      entry_type: "compra",
      farm_id: null,
      gta: "12345",
      health_status: "saudavel",
      invoice_number: null,
      lot_id: null,
      price_per_kg: 20,
      species: "bovino",
      tag: "BOI-001",
      weight_kg: 420,
    })
    expect(valid.success).toBe(true)

    const invalid = animalInputSchema.safeParse({
      age_range: "13_24",
      breed_id: "3d968468-c589-4c65-a097-9a3b52e32f4f",
      entry_date: "01-05-2026",
      entry_type: "compra",
      health_status: "saudavel",
      price_per_kg: -5,
      species: "bovino",
      tag: "A",
      weight_kg: 0,
    })
    expect(invalid.success).toBe(false)
  })

  it("validates expense input and partial expense updates", () => {
    expect(
      expenseInputSchema.safeParse({
        allocation_method: "cabecas",
        amount: 1500,
        description: "Medicamentos",
        expense_date: "2026-05-01",
        lot_ids: ["3d968468-c589-4c65-a097-9a3b52e32f4f"],
      }).success
    ).toBe(true)

    expect(
      expenseInputSchema.safeParse({
        allocation_method: "cabecas",
        amount: 0,
        description: "X",
        expense_date: "05/01/2026",
        lot_ids: [],
      }).success
    ).toBe(false)

    expect(
      expenseUpdateSchema.safeParse({
        description: "Descricao atualizada",
      }).success
    ).toBe(true)

    expect(expenseUpdateSchema.safeParse({ expense_date: "01-05-2026" }).success).toBe(
      false
    )
  })

  it("keeps FUNRURAL total rate aligned with component rates", () => {
    const total = funruralRates.inss + funruralRates.rat + funruralRates.senar
    expect(Number(total.toFixed(4))).toBe(funruralRates.total)
  })
})
