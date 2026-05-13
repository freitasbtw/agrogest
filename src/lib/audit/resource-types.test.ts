import { describe, expect, it } from "vitest"

import {
  auditResourceTypeLabel,
  auditResourceTypeLabels,
  auditResourceTypeOptions,
  auditResourceTypeFilterValues,
  normalizeAuditResourceType,
} from "./resource-types"

describe("audit resource type catalog", () => {
  it("possui label para todo tipo usado na escrita de logs", () => {
    expect(auditResourceTypeLabels).toMatchObject({
      animal: "Animal",
      animal_breed: "Raca",
      animal_loss: "Baixa individual",
      animal_lot: "Lote",
      expense: "Despesa",
      farm: "Fazenda",
      lot_loss: "Baixa de lote",
      lot_sale: "Venda de lote",
    })
  })

  it("normaliza tipos antigos para compatibilidade de historico", () => {
    expect(normalizeAuditResourceType("breed")).toBe("animal_breed")
    expect(normalizeAuditResourceType("lot")).toBe("animal_lot")
    expect(normalizeAuditResourceType("sale")).toBe("lot_sale")
  })

  it("reusa o catalogo como opcoes de filtro/exibicao", () => {
    expect(auditResourceTypeOptions).toContainEqual({
      label: "Venda de lote",
      value: "lot_sale",
    })
    expect(auditResourceTypeLabel("tipo_desconhecido")).toBe("tipo_desconhecido")
  })

  it("inclui aliases antigos ao filtrar resourceType normalizado", () => {
    expect(auditResourceTypeFilterValues("animal_lot")).toEqual([
      "animal_lot",
      "lot",
    ])
  })
})
