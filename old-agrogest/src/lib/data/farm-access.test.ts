import { describe, expect, it } from "vitest"

import { canAccessAnyFarmScope } from "./farm-access"

describe("farm access helpers", () => {
  it("permite acesso composto quando usuario restrito tem um dos escopos", () => {
    expect(
      canAccessAnyFarmScope(
        {
          canRead: (scope) => scope === "sales",
          isRestricted: true,
        },
        ["animals", "losses", "expenses", "sales"]
      )
    ).toBe(true)
  })

  it("nega acesso composto quando usuario restrito nao tem nenhum escopo", () => {
    expect(
      canAccessAnyFarmScope(
        {
          canRead: () => false,
          isRestricted: true,
        },
        ["animals", "losses"]
      )
    ).toBe(false)
  })
})
