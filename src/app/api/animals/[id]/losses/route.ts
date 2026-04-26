import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"
import { z } from "zod"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalLossInputSchema } from "@/lib/schemas/agro"
import type {
  AnimalLossInsert,
  AnimalUpdate,
} from "@/lib/supabase/database.types"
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
    return jsonError("Identificador de animal invalido.", 400)
  }

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const body = await readJson(request)
  const parsed = animalLossInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da baixa invalidos.", 422, zodIssues(parsed.error))
  }

  const { data: animal, error: animalError } = await auth.supabase
    .from("animals")
    .select("*")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .single()

  if (animalError) {
    return jsonError("Animal nao encontrado.", 404)
  }

  if (!animal.is_active) {
    return jsonError("Este animal ja foi baixado.", 409)
  }

  const lossPayload: AnimalLossInsert = {
    animal_id: animal.id,
    dia: animal.dia,
    loss_type: parsed.data.loss_type,
    lot_id: animal.lot_id,
    occurred_on: parsed.data.occurred_on,
    reason: parsed.data.reason,
    tag: animal.tag,
    user_id: auth.user.id,
  }

  const { data: loss, error: lossError } = await auth.supabase
    .from("animal_losses")
    .insert(lossPayload)
    .select("*")
    .single()

  if (lossError) {
    return jsonError("Nao foi possivel registrar a baixa do animal.", 500)
  }

  const animalUpdate: AnimalUpdate = {
    exit_date: parsed.data.occurred_on,
    exit_reason: parsed.data.reason,
    exit_type: parsed.data.loss_type,
    is_active: false,
  }

  const { data: updatedAnimal, error: updateAnimalError } = await auth.supabase
    .from("animals")
    .update(animalUpdate)
    .eq("id", animal.id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single()

  if (updateAnimalError) {
    return jsonError("A baixa foi registrada, mas o animal nao foi atualizado.", 500)
  }

  let updatedLot = null

  if (animal.lot_id) {
    const { data: lot } = await auth.supabase
      .from("animal_lots")
      .select("*")
      .eq("id", animal.lot_id)
      .eq("user_id", auth.user.id)
      .single()

    if (lot && lot.quantity > 0) {
      const { data: nextLot, error: updateLotError } = await auth.supabase
        .from("animal_lots")
        .update({ quantity: lot.quantity - 1 })
        .eq("id", lot.id)
        .eq("user_id", auth.user.id)
        .select("*")
        .single()

      if (updateLotError) {
        return jsonError("A baixa foi registrada, mas o saldo do lote nao foi atualizado.", 500)
      }

      updatedLot = nextLot
    }
  }

  revalidatePath("/dashboard")
  revalidatePath("/animals")
  revalidatePath("/losses")

  return NextResponse.json(
    { animal: updatedAnimal, loss, lot: updatedLot },
    { status: 201 }
  )
}
