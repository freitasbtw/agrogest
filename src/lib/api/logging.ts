type LogLevel = "error" | "warn"

type ApiLogPayload = {
  error?: unknown
  event: string
  level?: LogLevel
  message: string
  requestId?: string
  route?: string
  status?: number
  userId?: string
  [key: string]: unknown
}

type SecondaryFailurePayload = {
  error?: unknown
  event: string
  message: string
  requestId?: string
  route?: string
  status?: number
  userId?: string
  [key: string]: unknown
}

function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      message: error.message,
      name: error.name,
      stack: error.stack,
    }
  }

  if (
    typeof error === "object" &&
    error !== null &&
    ("message" in error || "code" in error)
  ) {
    return error
  }

  return { message: String(error) }
}

export function createRequestId(): string {
  return crypto.randomUUID()
}

export function logApiError({
  error,
  level = "error",
  ...payload
}: ApiLogPayload): void {
  const entry = {
    ...payload,
    error: error === undefined ? undefined : serializeError(error),
    level,
    timestamp: new Date().toISOString(),
  }

  if (level === "warn") {
    console.warn(JSON.stringify(entry))
    return
  }

  console.error(JSON.stringify(entry))
}

export function logSecondaryFailure(payload: SecondaryFailurePayload): void {
  logApiError({ ...payload, level: "warn" })
}
