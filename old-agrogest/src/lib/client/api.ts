import { apiErrorSchema } from "@/lib/schemas/agro"

export async function readResponseJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

export function apiErrorMessage(payload: unknown, fallback: string): string {
  const parsed = apiErrorSchema.safeParse(payload)

  if (!parsed.success) {
    return fallback
  }

  if (parsed.data.issues?.length) {
    return `${parsed.data.error} ${parsed.data.issues.join(" ")}`
  }

  return parsed.data.error
}

