import { describe, expect, it } from "vitest"

import {
  defaultBovineBreedNames,
  isDefaultBovineBreed,
  normalizeBreedName,
} from "./default-breeds"

describe("default bovine breeds", () => {
  it("keeps the bovine starter list required by onboarding", () => {
    expect(defaultBovineBreedNames).toEqual([
      "Nelore",
      "Angus",
      "Hereford",
      "Brahman",
      "Charolês",
      "Limousin",
      "Holandesa",
      "Jersey",
      "Gir",
      "Wagyu",
    ])
  })

  it("identifies seeded breeds without depending on case or extra spaces", () => {
    expect(
      isDefaultBovineBreed({ name: "  nelore ", species: "bovino" })
    ).toBe(true)
    expect(isDefaultBovineBreed({ name: "Nelore", species: "suino" })).toBe(
      false
    )
    expect(isDefaultBovineBreed({ name: "Tabapuã", species: "bovino" })).toBe(
      false
    )
  })

  it("normalizes names with the same case rule used by the unique index", () => {
    expect(normalizeBreedName(" ANGUS ")).toBe("angus")
  })
})
