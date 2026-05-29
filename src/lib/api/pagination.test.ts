import { describe, expect, it } from "vitest"

import {
  cleanSearchTerm,
  ilikeOrFilter,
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

  it("monta filtro or ilike para multiplas colunas", () => {
    expect(ilikeOrFilter(["tag", "dia"], "boi")).toBe(
      'tag.ilike."%boi%",dia.ilike."%boi%"'
    )
  })

  it("neutraliza separadores postgrest no termo de busca", () => {
    // Uma virgula nao deve criar uma condicao extra no .or(); fica dentro do
    // valor entre aspas.
    expect(ilikeOrFilter(["tag"], "a,id.gt.0")).toBe(
      'tag.ilike."%a,id.gt.0%"'
    )
    // Aspas no termo sao escapadas e nao quebram o valor citado.
    expect(ilikeOrFilter(["tag"], 'a"b')).toBe('tag.ilike."%a\\"b%"')
  })
})
