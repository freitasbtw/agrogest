import { z } from "zod"
import { describe, expect, it } from "vitest"

import {
  jsonError,
  readJson,
  rpcErrorMessage,
  rpcErrorStatus,
  zodIssues,
} from "@/lib/api"

describe("api helpers", () => {
  it("builds JSON error responses with status and payload", async () => {
    const response = jsonError("Falha", 422, ["campo: obrigatorio"])
    expect(response.status).toBe(422)
    await expect(response.json()).resolves.toEqual({
      error: "Falha",
      issues: ["campo: obrigatorio"],
    })
  })

  it("reads valid json bodies and returns null for invalid json", async () => {
    const validRequest = new Request("http://localhost", {
      body: JSON.stringify({ ok: true }),
      method: "POST",
    })
    await expect(readJson(validRequest)).resolves.toEqual({ ok: true })

    const invalidRequest = new Request("http://localhost", {
      body: "{invalid json",
      method: "POST",
    })
    await expect(readJson(invalidRequest)).resolves.toBeNull()
  })

  it("formats zod issues with field path and root errors", () => {
    const schema = z.object({
      farm: z.object({
        name: z.string().min(3),
      }),
    })

    const parsed = schema.safeParse({ farm: { name: "ab" } })
    if (parsed.success) {
      throw new Error("Expected validation failure")
    }

    expect(zodIssues(parsed.error)).toEqual([
      "farm.name: Too small: expected string to have >=3 characters",
    ])

    const rootError = zodIssues(
      z.array(z.string()).safeParse("invalid").error as z.ZodError
    )
    expect(rootError).toEqual(["Invalid input: expected array, received string"])
  })

  it("returns database rpc custom message only for P0001", () => {
    expect(rpcErrorMessage({ code: "P0001", message: "Mensagem do banco" }, "fallback")).toBe(
      "Mensagem do banco"
    )
    expect(rpcErrorMessage({ code: "P0002", message: "Outra" }, "fallback")).toBe("fallback")
    expect(rpcErrorMessage({}, "fallback")).toBe("fallback")
  })

  it("maps rpc errors by message and error code", () => {
    expect(rpcErrorStatus({ message: "usuario nao pertence ao lote" })).toBe(403)
    expect(rpcErrorStatus({ message: "registro nao encontrado" })).toBe(404)
    expect(rpcErrorStatus({ message: "ja foi vendido" })).toBe(409)
    expect(rpcErrorStatus({ message: "saldo insuficiente" })).toBe(422)

    expect(rpcErrorStatus({ code: "23503" })).toBe(409)
    expect(rpcErrorStatus({ code: "23505" })).toBe(409)
    expect(rpcErrorStatus({ code: "23514" })).toBe(422)
    expect(rpcErrorStatus({ code: "22P02" })).toBe(422)
    expect(rpcErrorStatus({ code: "unknown", message: "erro inesperado" })).toBe(500)
  })
})
