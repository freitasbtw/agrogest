import { describe, expect, it } from "vitest"

import {
  animalBreedsMigrationMessage,
  animalLotsMigrationMessage,
  atomicOperationsMigrationMessage,
  isMissingSupabaseColumn,
  isMissingSupabaseFunction,
  isMissingSupabaseTable,
  lossActionsMigrationMessage,
  lotQuantityZeroMigrationMessage,
  lotSaleOperationsMigrationMessage,
  lotSalesMigrationMessage,
  salePriceReferencesMigrationMessage,
} from "@/lib/supabase/errors"

describe("supabase error helpers", () => {
  it("detects missing table errors", () => {
    expect(isMissingSupabaseTable(null, "animal_lots")).toBe(false)
    expect(
      isMissingSupabaseTable(
        { code: "PGRST205", message: "Could not find table 'public.animal_lots'" },
        "animal_lots"
      )
    ).toBe(true)
    expect(
      isMissingSupabaseTable(
        { code: "PGRST205", message: "Could not find table 'animal_lots'" },
        "animal_lots"
      )
    ).toBe(true)
    expect(
      isMissingSupabaseTable(
        { code: "PGRST204", message: "Could not find table 'public.animal_lots'" },
        "animal_lots"
      )
    ).toBe(false)
  })

  it("detects missing column errors", () => {
    expect(isMissingSupabaseColumn(undefined, "breed_id")).toBe(false)
    expect(isMissingSupabaseColumn({ code: "PGRST204" }, "breed_id")).toBe(true)
    expect(
      isMissingSupabaseColumn({ message: "Column Breed_ID does not exist" }, "breed_id")
    ).toBe(true)
    expect(isMissingSupabaseColumn({ message: "other error" }, "breed_id")).toBe(false)
  })

  it("detects missing function errors", () => {
    expect(isMissingSupabaseFunction(null, "sell_animal_lot")).toBe(false)
    expect(
      isMissingSupabaseFunction(
        { code: "PGRST202", message: "Function sell_animal_lot not found" },
        "sell_animal_lot"
      )
    ).toBe(true)
    expect(
      isMissingSupabaseFunction(
        { code: "PGRST202", message: "Another function not found" },
        "sell_animal_lot"
      )
    ).toBe(false)
  })

  it("exposes migration guidance messages", () => {
    expect(animalLotsMigrationMessage()).toContain("animal_lots")
    expect(animalBreedsMigrationMessage()).toContain("animal_breeds")
    expect(lotSalesMigrationMessage()).toContain("lot_sales")
    expect(salePriceReferencesMigrationMessage()).toContain("sale_price_references")
    expect(lotSaleOperationsMigrationMessage()).toContain("venda")
    expect(lotQuantityZeroMigrationMessage()).toContain("saldo zero")
    expect(atomicOperationsMigrationMessage()).toContain("funcoes transacionais")
    expect(lossActionsMigrationMessage()).toContain("baixas")
  })
})
