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
  animalLotLossMutationResponseSchema,
  animalLotLossUpdateSchema,
} from "@/lib/schemas/agro"
import {
  isMissingSupabaseFunction,
  lossActionsMigrationMessage,
} from "@/lib/supabase/errors"
import { writeLog } from "@/lib/supabase/logger"

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
}

function mutationErrorMessage(error: { code?: string; message?: string }) {
  return isMissingSupabaseFunction(error, "update_animal_lot_loss") ||
    isMissingSupabaseFunction(error, "delete_animal_lot_loss")
    ? lossActionsMigrationMessage()
    : rpcErrorMessage(error, "Nao foi possivel alterar a baixa.")
}

function mutationErrorStatus(error: { code?: string; message?: string }) {
  return isMissingSupabaseFunction(error, "update_animal_lot_loss") ||
    isMissingSupabaseFunction(error, "delete_animal_lot_loss")
    ? 500
    : rpcErrorStatus(error)
}

export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de baixa invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const body = await readJson(request)
  const parsed = animalLotLossUpdateSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da baixa invalidos.", 422, zodIssues(parsed.error))
  }

  const { data, error } = await auth.supabase.rpc("update_animal_lot_loss", {
    p_loss_id: id.data,
    p_loss_type: parsed.data.loss_type,
    p_occurred_on: parsed.data.occurred_on,
    p_quantity: parsed.data.quantity,
    p_reason: parsed.data.reason,
  })

  if (error) {
    return jsonError(mutationErrorMessage(error), mutationErrorStatus(error))
  }

  const response = animalLotLossMutationResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou uma baixa em formato inesperado.", 500)
  }

  revalidatePath("/dashboard")

  revalidatePath("/management")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({
    action: "update",
    resourceId: response.data.loss.id,
    resourceName: response.data.lot.name,
    resourceType: "lot_loss",
    userId: auth.user.id,
  })

  return NextResponse.json(response.data)
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de baixa invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const { data, error } = await auth.supabase.rpc("delete_animal_lot_loss", {
    p_loss_id: id.data,
  })

  if (error) {
    return jsonError(mutationErrorMessage(error), mutationErrorStatus(error))
  }

  const response = animalLotLossMutationResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou uma baixa em formato inesperado.", 500)
  }

  revalidatePath("/dashboard")

  revalidatePath("/management")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({
    action: "delete",
    resourceId: response.data.loss.id,
    resourceName: response.data.lot.name,
    resourceType: "lot_loss",
    userId: auth.user.id,
  })

  return NextResponse.json(response.data)
}
