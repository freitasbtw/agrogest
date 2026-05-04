import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"
import { z } from "zod"

import {
  jsonError,
  readJson,
  rpcErrorMessage,
  rpcErrorStatus,
  zodIssues,
} from "@/lib/api"
import {
  animalLotLossInputSchema,
  animalLotLossResponseSchema,
} from "@/lib/schemas/agro"
import { writeLog } from "@/lib/supabase/logger"
import {
  atomicOperationsMigrationMessage,
  isMissingSupabaseFunction,
} from "@/lib/supabase/errors"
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

  const { data, error } = await auth.supabase.rpc("record_animal_lot_loss", {
    p_loss_type: parsed.data.loss_type,
    p_lot_id: id.data,
    p_occurred_on: parsed.data.occurred_on,
    p_quantity: parsed.data.quantity,
    p_reason: parsed.data.reason,
  })

  if (error) {
    return jsonError(
      isMissingSupabaseFunction(error, "record_animal_lot_loss")
        ? atomicOperationsMigrationMessage()
        : rpcErrorMessage(error, "Nao foi possivel registrar a baixa."),
      isMissingSupabaseFunction(error, "record_animal_lot_loss")
        ? 500
        : rpcErrorStatus(error)
    )
  }

  const response = animalLotLossResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou uma baixa em formato inesperado.", 500)
  }

  revalidatePath("/dashboard")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "create", resourceType: "lot_loss", resourceId: id.data, userId: auth.user.id })

  return NextResponse.json(response.data, { status: 201 })
}
