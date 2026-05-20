import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { z } from "zod"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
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

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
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

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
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

  revalidatePath("/management")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "create", resourceType: "lot_loss", resourceId: id.data, userId: auth.user.id })

  return NextResponse.json(response.data, { status: 201 })
}
