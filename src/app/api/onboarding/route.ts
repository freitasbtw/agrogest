import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { onboardingActionSchema } from "@/lib/schemas/onboarding"
import type { UserOnboardingInsert } from "@/lib/supabase/database.types"
import {
  isMissingSupabaseTable,
  onboardingMigrationMessage,
} from "@/lib/supabase/errors"
import { createSupabaseServerClient } from "@/lib/supabase/server"

async function getAuthenticatedContext(): Promise<
  | {
      supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>
      user: User
    }
  | { response: NextResponse }
> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return { response: jsonError("Supabase nao configurado.", 500) }
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || user === null) {
    return { response: jsonError("Sessao invalida.", 401) }
  }

  return { supabase, user }
}

export async function PATCH(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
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

  return NextResponse.json({ onboarding: data })
}
