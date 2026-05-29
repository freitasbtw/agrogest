import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import {
  cleanSearchTerm,
  ilikeOrFilter,
  paginationFromSearchParams,
  paginationMeta,
} from "@/lib/api/pagination"
import { farmInputSchema } from "@/lib/schemas/agro"
import type { FarmInsert } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"

export async function GET(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const url = new URL(request.url)
  const pagination = paginationFromSearchParams(url.searchParams)
  const search = cleanSearchTerm(url.searchParams.get("q"))
  let query = context.supabase
    .from("farms")
    .select("*", { count: "exact" })

  if (search) {
    query = query.or(ilikeOrFilter(["name", "location"], search))
  }

  const { count, data, error } = await query
    .order("created_at", { ascending: false })
    .range(pagination.from, pagination.to)

  if (error) {
    return jsonError("Nao foi possivel listar as fazendas.", 500)
  }

  return NextResponse.json({
    farms: data,
    pagination: paginationMeta(count, pagination),
  })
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

  revalidatePath("/management")
  revalidatePath("/farms")

  writeLog({ action: "create", resourceType: "farm", resourceId: data.id, resourceName: data.name, userId: context.user.id })

  return NextResponse.json({ farm: data }, { status: 201 })
}
