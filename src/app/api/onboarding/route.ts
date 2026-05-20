import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { onboardingActionSchema } from "@/lib/schemas/onboarding"
import type { UserOnboardingInsert } from "@/lib/supabase/database.types"
import {
  isMissingSupabaseTable,
  onboardingMigrationMessage,
} from "@/lib/supabase/errors"

export async function PATCH(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = onboardingActionSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Acao de onboarding invalida.", 422, zodIssues(parsed.error))
  }

  const now = new Date().toISOString()
  const payload: UserOnboardingInsert =
    parsed.data.action === "skip"
      ? {
          skipped_at: now,
          user_id: context.user.id,
        }
      : {
          completed_at: now,
          completed_reason: "manual",
          skipped_at: null,
          user_id: context.user.id,
        }

  const { data, error } = await context.supabase
    .from("user_onboarding")
    .upsert(payload, { onConflict: "user_id" })
    .select("*")
    .single()

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "user_onboarding")
        ? onboardingMigrationMessage()
        : "Nao foi possivel atualizar o onboarding.",
      500
    )
  }

  revalidatePath("/dashboard")

  revalidatePath("/management")

  return NextResponse.json({ onboarding: data })
}
