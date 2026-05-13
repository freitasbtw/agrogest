import { describe, expect, it } from "vitest"

import {
  cleanSearchTerm,
  paginationFromSearchParams,
  paginationMeta,
} from "./pagination"

describe("api pagination helpers", () => {
  it("normaliza pagina e pageSize com limite maximo", () => {
    const params = paginationFromSearchParams(
      new URLSearchParams("page=3&pageSize=999")
    )

    expect(params).toEqual({ from: 200, page: 3, pageSize: 100, to: 299 })
  })

  it("calcula metadata sem pageCount zero", () => {
    expect(
      paginationMeta(0, { from: 0, page: 1, pageSize: 25, to: 24 })
    ).toEqual({ page: 1, pageCount: 1, pageSize: 25, total: 0 })
  })

  it("escapa curingas de busca ilike", () => {
    expect(cleanSearchTerm(" boi_% ")).toBe("boi\\_\\%")
  })
})
