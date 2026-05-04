import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"
import { z } from "zod"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { farmUpdateSchema } from "@/lib/schemas/agro"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { FarmUpdate } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
}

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

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de fazenda invalido.", 400)
  }

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const { data, error } = await auth.supabase
    .from("farms")
    .select("*")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .single()

  if (error) {
    return jsonError("Fazenda nao encontrada.", 404)
  }

  return NextResponse.json({ farm: data })
}

export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de fazenda invalido.", 400)
  }

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const body = await readJson(request)
  const parsed = farmUpdateSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da fazenda invalidos.", 422, zodIssues(parsed.error))
  }

  if (Object.keys(parsed.data).length === 0) {
    return jsonError("Nenhum campo informado.", 400)
  }

  const updatePayload: FarmUpdate = parsed.data

  const { data, error } = await auth.supabase
    .from("farms")
    .update(updatePayload)
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .select("*")
    .single()

  if (error) {
    return jsonError("Nao foi possivel atualizar a fazenda.", 500)
  }

  revalidatePath("/dashboard")
  revalidatePath("/farms")
  revalidatePath("/animals")

  writeLog({ action: "update", resourceType: "farm", resourceId: data.id, resourceName: data.name, userId: auth.user.id })

  return NextResponse.json({ farm: data })
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de fazenda invalido.", 400)
  }

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const { error } = await auth.supabase
    .from("farms")
    .delete()
    .eq("id", id.data)
    .eq("user_id", auth.user.id)

  if (error) {
    return jsonError("Nao foi possivel remover a fazenda.", 500)
  }

  revalidatePath("/dashboard")
  revalidatePath("/farms")
  revalidatePath("/animals")

  writeLog({ action: "delete", resourceType: "farm", resourceId: id.data, userId: auth.user.id })

  return NextResponse.json({ ok: true })
}
