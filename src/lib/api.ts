import { NextResponse } from "next/server"
import type { ZodError } from "zod"

export type ApiErrorBody = {
  error: string
  issues?: string[]
}

export function jsonError(
  error: string,
  status: number,
  issues?: string[]
): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error, issues }, { status })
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

