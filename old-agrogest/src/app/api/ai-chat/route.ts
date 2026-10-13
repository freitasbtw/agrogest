import { NextResponse } from "next/server"
import { z } from "zod"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { consumeRateLimit } from "@/lib/api/rate-limit"
import { extractOpenRouterAssistantMessage } from "@/lib/ai/openrouter"

const chatMessageSchema = z.object({
  content: z.string().trim().min(1).max(2_000),
  role: z.enum(["assistant", "user"]),
})

const aiChatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1).max(12),
})

const openRouterErrorSchema = z.object({
  error: z
    .object({
      message: z.string().optional(),
    })
    .optional(),
})

const OPENROUTER_CHAT_COMPLETIONS_URL =
  "https://openrouter.ai/api/v1/chat/completions"
const OPENROUTER_DEFAULT_MODEL =
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free"
const OPENROUTER_MAX_COMPLETION_TOKENS = 1_200

const systemMessage = {
  content:
    "Voce e um assistente do AgroGest. Responda em portugues do Brasil, de forma objetiva, sobre gestao agropecuaria, lotes, despesas, vendas, GMD e analises. Nesta primeira versao, nao afirme que consultou dados reais da conta do usuario.",
  role: "system",
} as const

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const apiKey = process.env.OPENROUTER_API_KEY

  if (!apiKey) {
    return jsonError("OPENROUTER_API_KEY nao configurada no servidor.", 500)
  }

  const rateLimit = await consumeRateLimit(context.supabase, {
    bucket: "ai_chat",
    maxRequests: 15,
    windowSeconds: 60,
  })

  if (!rateLimit.allowed) {
    const response = jsonError(
      "Muitas mensagens em pouco tempo. Aguarde alguns instantes e tente novamente.",
      429
    )
    response.headers.set("Retry-After", String(rateLimit.retry_after))
    return response
  }

  const body = await readJson(request)
  const parsed = aiChatRequestSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Mensagem invalida para o chat IA.", 422, zodIssues(parsed.error))
  }

  let response: Response

  try {
    response = await fetch(OPENROUTER_CHAT_COMPLETIONS_URL, {
      body: JSON.stringify({
        max_completion_tokens: OPENROUTER_MAX_COMPLETION_TOKENS,
        messages: [systemMessage, ...parsed.data.messages],
        model: process.env.OPENROUTER_MODEL ?? OPENROUTER_DEFAULT_MODEL,
        reasoning: {
          effort: "none",
          exclude: true,
        },
        temperature: 0.3,
      }),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer":
          process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
        "X-Title": "AgroGest",
      },
      method: "POST",
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    return jsonError("Nao foi possivel conectar ao OpenRouter.", 502)
  }

  if (!response.ok) {
    const errorPayload = await response.json().catch(() => null)
    const parsedError = openRouterErrorSchema.safeParse(errorPayload)
    const upstreamMessage = parsedError.success
      ? parsedError.data.error?.message
      : undefined

    return jsonError(
      upstreamMessage
        ? `Nao foi possivel obter resposta da IA. OpenRouter: ${upstreamMessage}`
        : "Nao foi possivel obter resposta da IA.",
      response.status
    )
  }

  const payload = await response.json()
  const result = extractOpenRouterAssistantMessage(payload)

  if (!result.message) {
    return jsonError(
      result.finishReason === "length" || result.hasReasoningOnly
        ? "A IA consumiu a resposta em raciocinio interno e nao retornou texto. Tente novamente."
        : "A IA retornou uma resposta sem texto.",
      502
    )
  }

  return NextResponse.json({ message: result.message })
}
