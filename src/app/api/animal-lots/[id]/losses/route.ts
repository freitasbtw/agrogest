import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"
import { z } from "zod"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalLotLossInputSchema } from "@/lib/schemas/agro"
import type { AnimalLotLossInsert } from "@/lib/supabase/database.types"
import { createSupabaseServerClient } from "@/lib/supabase/server"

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

export async function POST(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de lote invalido.", 400)
  }

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const body = await readJson(request)
  const parsed = animalLotLossInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da baixa invalidos.", 422, zodIssues(parsed.error))
  }

  const { data: lot, error: lotError } = await auth.supabase
    .from("animal_lots")
    .select("*")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .single()

  if (lotError) {
    return jsonError("Lote nao encontrado.", 404)
  }

  if (parsed.data.quantity > lot.quantity) {
    return jsonError("A quantidade da baixa excede o saldo atual do lote.", 422)
  }

  const lossPayload: AnimalLotLossInsert = {
    ...parsed.data,
    lot_id: lot.id,
    user_id: auth.user.id,
  }

  const { data: loss, error: lossError } = await auth.supabase
    .from("animal_lot_losses")
    .insert(lossPayload)
    .select("*")
    .single()

  if (lossError) {
    return jsonError("Nao foi possivel registrar a baixa.", 500)
  }

  const { data: updatedLot, error: updateError } = await auth.supabase
    .from("animal_lots")
    .update({ quantity: lot.quantity - parsed.data.quantity })
    .eq("id", lot.id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single()

  if (updateError) {
    return jsonError("A baixa foi registrada, mas o saldo do lote nao foi atualizado.", 500)
  }

  revalidatePath("/dashboard")
  revalidatePath("/animals")
  revalidatePath("/losses")

  return NextResponse.json({ loss, lot: updatedLot }, { status: 201 })
}
