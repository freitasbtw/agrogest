import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { farmInputSchema } from "@/lib/schemas/agro"
import type { FarmInsert } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"

export async function GET(): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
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
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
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
