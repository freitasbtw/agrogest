import { z } from "zod"

const contentPartSchema = z.union([
  z.string(),
  z
    .object({
      text: z.string().optional(),
      type: z.string().optional(),
    })
    .passthrough(),
])

const openRouterResponseSchema = z
  .object({
    choices: z
      .array(
        z
          .object({
            finish_reason: z.string().nullable().optional(),
            message: z
              .object({
                content: z
                  .union([z.string(), z.array(contentPartSchema)])
                  .nullable()
                  .optional(),
                reasoning: z.string().nullable().optional(),
              })
              .passthrough(),
          })
          .passthrough()
      )
      .min(1),
  })
  .passthrough()

export type OpenRouterAssistantMessage = {
  finishReason?: null | string
  hasReasoningOnly: boolean
  message: null | string
}

export function extractOpenRouterAssistantMessage(
  payload: unknown
): OpenRouterAssistantMessage {
  const result = openRouterResponseSchema.safeParse(payload)

  if (!result.success) {
    return {
      hasReasoningOnly: false,
      message: null,
    }
  }

  const choice = result.data.choices[0]
  const message = normalizeOpenRouterContent(choice.message.content)

  return {
    finishReason: choice.finish_reason,
    hasReasoningOnly: !message && Boolean(choice.message.reasoning?.trim()),
    message,
  }
}

function normalizeOpenRouterContent(
  content: null | string | Array<z.infer<typeof contentPartSchema>> | undefined
): null | string {
  if (typeof content === "string") {
    return content.trim() || null
  }

  if (!Array.isArray(content)) {
    return null
  }

  const text = content
    .map((part) => {
      if (typeof part === "string") {
        return part
      }

      return part.text ?? ""
    })
    .join("")
    .trim()

  return text || null
}
