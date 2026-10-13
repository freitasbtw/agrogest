import { describe, expect, it } from "vitest"

import { prependItem, removeById, replaceById } from "./collections"

describe("client collection helpers", () => {
  it("replaces an item by id without changing the rest", () => {
    expect(
      replaceById(
        [
          { id: "a", name: "A" },
          { id: "b", name: "B" },
        ],
        { id: "b", name: "B atualizado" }
      )
    ).toEqual([
      { id: "a", name: "A" },
      { id: "b", name: "B atualizado" },
    ])
  })

  it("removes an item by id", () => {
    expect(
      removeById(
        [
          { id: "a", name: "A" },
          { id: "b", name: "B" },
        ],
        "a"
      )
    ).toEqual([{ id: "b", name: "B" }])
  })

  it("prepends an item preserving existing order", () => {
    expect(prependItem(["novo"], "mais novo")).toEqual(["mais novo", "novo"])
  })
})
