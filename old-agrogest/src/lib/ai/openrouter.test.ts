import { describe, expect, it } from "vitest"

import { extractOpenRouterAssistantMessage } from "./openrouter"

describe("extractOpenRouterAssistantMessage", () => {
  it("extrai texto simples retornado pelo OpenRouter", () => {
    expect(
      extractOpenRouterAssistantMessage({
        choices: [
          {
            finish_reason: "stop",
            message: {
              content: " Nelore e uma raca zebuina. ",
              role: "assistant",
            },
          },
        ],
      })
    ).toEqual({
      finishReason: "stop",
      hasReasoningOnly: false,
      message: "Nelore e uma raca zebuina.",
    })
  })

  it("extrai texto quando o provedor retorna partes de conteudo", () => {
    expect(
      extractOpenRouterAssistantMessage({
        choices: [
          {
            message: {
              content: [
                { text: "Nelore", type: "text" },
                " e comum na pecuaria de corte.",
              ],
            },
          },
        ],
      }).message
    ).toBe("Nelore e comum na pecuaria de corte.")
  })

  it("identifica resposta que veio apenas como raciocinio interno", () => {
    expect(
      extractOpenRouterAssistantMessage({
        choices: [
          {
            finish_reason: "length",
            message: {
              content: null,
              reasoning: "Vou pensar sobre a raca antes de responder.",
            },
          },
        ],
      })
    ).toEqual({
      finishReason: "length",
      hasReasoningOnly: true,
      message: null,
    })
  })

  it("trata payload inesperado como ausencia de mensagem", () => {
    expect(extractOpenRouterAssistantMessage({})).toEqual({
      hasReasoningOnly: false,
      message: null,
    })
  })
})
