import { NextResponse } from "next/server"
import type { ZodError } from "zod"

import { createRequestId, logApiError } from "@/lib/api/logging"

export type ApiErrorBody = {
  error: string
  issues?: string[]
  requestId?: string
}

type SupabaseErrorLike = {
  code?: string
  message?: string
}

export function jsonError(
  error: string,
  status: number,
  issues?: string[]
): NextResponse<ApiErrorBody> {
  const requestId = status >= 500 ? createRequestId() : undefined

  if (requestId) {
    logApiError({
      error: new Error(error),
      event: "api_error_response",
      issues,
      message: "API route returned an operational error response.",
      requestId,
      status,
    })
  }

  return NextResponse.json({ error, issues, requestId }, { status })
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export function zodIssues(error: ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join(".")
    return path ? `${path}: ${issue.message}` : issue.message
  })
}

export function rpcErrorMessage(
  error: SupabaseErrorLike,
  fallback: string
): string {
  if (error.code === "P0001" && error.message) {
    return error.message
  }

  return fallback
}

export function rpcErrorStatus(error: SupabaseErrorLike): number {
  const message = error.message?.toLowerCase() ?? ""

  if (message.includes("nao pertence")) {
    return 403
  }

  if (message.includes("nao encontrado")) {
    return 404
  }

  if (message.includes("ja foi") || message.includes("ja existe")) {
    return 409
  }

  if (
    message.includes("excede") ||
    message.includes("insuficiente") ||
    message.includes("invalida") ||
    message.includes("repetidos") ||
    message.includes("selecione") ||
    message.includes("precisam")
  ) {
    return 422
  }

  if (error.code === "23503" || error.code === "23505") {
    return 409
  }

  if (error.code === "23514" || error.code === "22P02") {
    return 422
  }

  return 500
}
