import { describe, expect, it } from "vitest"

import { apiErrorMessage, readResponseJson } from "@/lib/client/api"

describe("client api helpers", () => {
  it("reads json response payload and returns null on invalid body", async () => {
    const validResponse = new Response(JSON.stringify({ value: 123 }))
    await expect(readResponseJson(validResponse)).resolves.toEqual({ value: 123 })

    const invalidResponse = new Response("{invalid")
    await expect(readResponseJson(invalidResponse)).resolves.toBeNull()
  })

  it("builds api error message with and without issues", () => {
    expect(apiErrorMessage("bad", "fallback")).toBe("fallback")
    expect(apiErrorMessage({ error: "Falha" }, "fallback")).toBe("Falha")
    expect(
      apiErrorMessage(
        { error: "Falha", issues: ["campo obrigatorio", "valor invalido"] },
        "fallback"
      )
    ).toBe("Falha campo obrigatorio valor invalido")
  })
})
