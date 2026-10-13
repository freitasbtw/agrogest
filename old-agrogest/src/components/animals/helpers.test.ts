import { describe, expect, it } from "vitest"

import {
  animalPayloadFromDraft,
  ageRangeLabel,
  getPageCount,
  optionalText,
  pageTokens,
  pagedItems,
  positiveProduct,
  statusVariant,
} from "./helpers"
import { emptyAnimalDraft } from "./constants"

describe("animals helpers", () => {
  it("positiveProduct multiplica valores positivos e zera quando invalido", () => {
    expect(positiveProduct(["2", "3"])).toBe(6)
    expect(positiveProduct(["2", "0"])).toBe(0)
    expect(positiveProduct(["2", "abc"])).toBe(0)
  })

  it("optionalText normaliza vazio para null", () => {
    expect(optionalText("  oi ")).toBe("oi")
    expect(optionalText("   ")).toBeNull()
  })

  it("ageRangeLabel trata valor ausente", () => {
    expect(ageRangeLabel(null)).toBe("Idade não informada")
    expect(ageRangeLabel("0_4")).toContain("meses")
  })

  it("statusVariant marca tratamento e quarentena como destrutivo", () => {
    expect(statusVariant("tratamento")).toBe("destructive")
    expect(statusVariant("quarentena")).toBe("destructive")
    expect(statusVariant("saudavel")).toBe("secondary")
  })

  it("paginacao calcula contagem, tokens e fatias", () => {
    expect(getPageCount(0)).toBe(1)
    expect(getPageCount(9)).toBe(2)
    expect(pageTokens(1, 3)).toEqual([1, 2, 3])
    expect(pageTokens(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10])
    expect(pagedItems([1, 2, 3, 4, 5, 6, 7, 8, 9], 2)).toEqual([9])
  })

  it("animalPayloadFromDraft converte numeros e remove vinculo de fazenda", () => {
    const payload = animalPayloadFromDraft({
      ...emptyAnimalDraft,
      price_per_kg: "10",
      weight_kg: "5",
      tag: "BOI-1",
    })

    expect(payload.farm_id).toBeNull()
    expect(payload.price_per_kg).toBe(10)
    expect(payload.weight_kg).toBe(5)
    expect(payload.tag).toBe("BOI-1")
  })
})
