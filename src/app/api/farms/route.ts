import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { farmInputSchema } from "@/lib/schemas/agro"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { FarmInsert } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"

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

export async function GET(): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
    return context.response
  }

  const { data, error } = await context.supabase
    .from("farms")
    .select("*")
    .eq("user_id", context.user.id)
    .order("created_at", { ascending: false })

  if (error) {
    return jsonError("Nao foi possivel listar as fazendas.", 500)
  }

  return NextResponse.json({ farms: data })
}

export async function POST(
  request: Request
): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = farmInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da fazenda invalidos.", 422, zodIssues(parsed.error))
  }

  const insertPayload: FarmInsert = {
    ...parsed.data,
    user_id: context.user.id,
  }

  const { data, error } = await context.supabase
    .from("farms")
    .insert(insertPayload)
    .select("*")
    .single()

  if (error) {
    return jsonError("Nao foi possivel criar a fazenda.", 500)
  }

  revalidatePath("/dashboard")
  revalidatePath("/farms")

  writeLog({ action: "create", resourceType: "farm", resourceId: data.id, resourceName: data.name, userId: context.user.id })

  return NextResponse.json({ farm: data }, { status: 201 })
}
