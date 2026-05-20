import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { z } from "zod"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
  resolveFarmAccess,
  resolveLotAccess,
  userOwnsBreedForSpecies,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalLotUpdateSchema } from "@/lib/schemas/agro"
import { writeLog } from "@/lib/supabase/logger"
import type { AnimalLotUpdate } from "@/lib/supabase/database.types"
import {
  animalLotsMigrationMessage,
  isMissingSupabaseTable,
} from "@/lib/supabase/errors"

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(
  _request: Request,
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

  const { data, error } = await auth.supabase
    .from("animal_lots")
    .select("*")
    .eq("id", id.data)
    .single()

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Lote nao encontrado.",
      isMissingSupabaseTable(error, "animal_lots") ? 500 : 404
    )
  }

  return NextResponse.json({ lot: data })
}

export async function PATCH(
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
  const parsed = animalLotUpdateSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados do lote invalidos.", 422, zodIssues(parsed.error))
  }

  if (Object.keys(parsed.data).length === 0) {
    return jsonError("Nenhum campo informado.", 400)
  }

  const { data: currentLot, error: currentError } = await auth.supabase
    .from("animal_lots")
    .select("breed_id,farm_id,species,user_id")
    .eq("id", id.data)
    .single()

  if (currentError) {
    return jsonError(
      isMissingSupabaseTable(currentError, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Lote nao encontrado.",
      isMissingSupabaseTable(currentError, "animal_lots") ? 500 : 404
    )
  }

  const currentAccess = await resolveLotAccess(
    auth.supabase,
    auth.user.id,
    id.data,
    "animals",
    "write"
  )

  if (!currentAccess) {
    return jsonError("Sem permissao para editar este lote.", 403)
  }

  const targetFarmAccess =
    parsed.data.farm_id !== undefined
      ? await resolveFarmAccess(
          auth.supabase,
          auth.user.id,
          parsed.data.farm_id,
          "animals",
          "write"
        )
      : currentLot.farm_id
        ? await resolveFarmAccess(
            auth.supabase,
            auth.user.id,
            currentLot.farm_id,
            "animals",
            "write"
          )
        : currentAccess
  const ownerUserId = targetFarmAccess?.ownerUserId ?? currentAccess.ownerUserId
  const effectiveBreedId = parsed.data.breed_id ?? currentLot.breed_id
  const effectiveSpecies = parsed.data.species ?? currentLot.species

  const [ownsFarm, ownsBreed] = await Promise.all([
    Promise.resolve(Boolean(targetFarmAccess)),
    userOwnsBreedForSpecies(
      auth.supabase,
      ownerUserId,
      effectiveBreedId,
      effectiveSpecies
    ),
  ])

  if (!ownsFarm) {
    return jsonError("Fazenda nao pertence a conta atual.", 403)
  }

  if (!ownsBreed) {
    return jsonError("Raca nao pertence a conta atual ou nao combina com a especie.", 403)
  }

  const updatePayload: AnimalLotUpdate = { ...parsed.data, user_id: ownerUserId }

  const { data, error } = await auth.supabase
    .from("animal_lots")
    .update(updatePayload)
    .eq("id", id.data)
    .select("*")
    .single()

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Nao foi possivel atualizar o lote.",
      500
    )
  }

  revalidatePath("/dashboard")

  revalidatePath("/management")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "update", actorUserId: auth.user.id, farmId: data.farm_id, resourceType: "animal_lot", resourceId: data.id, resourceName: data.name, userId: data.user_id })

  return NextResponse.json({ lot: data })
}

export async function DELETE(
  _request: Request,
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

  const access = await resolveLotAccess(
    auth.supabase,
    auth.user.id,
    id.data,
    "animals",
    "write"
  )

  if (!access) {
    return jsonError("Sem permissao para remover este lote.", 403)
  }

  const { count: linkedAnimalsCount, error: linkedAnimalsError } = await auth.supabase
    .from("animals")
    .select("id", { count: "exact", head: true })
    .eq("lot_id", id.data)

  if (linkedAnimalsError) {
    return jsonError("Nao foi possivel validar os animais vinculados ao lote.", 500)
  }

  if ((linkedAnimalsCount ?? 0) > 0) {
    return jsonError(
      "Nao e possivel remover um lote com animais vinculados.",
      409
    )
  }

  const { error } = await auth.supabase
    .from("animal_lots")
    .delete()
    .eq("id", id.data)

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Nao foi possivel remover o lote.",
      500
    )
  }

  revalidatePath("/dashboard")

  revalidatePath("/management")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "delete", actorUserId: auth.user.id, farmId: access.farmId, resourceType: "animal_lot", resourceId: id.data, userId: access.ownerUserId })

  return NextResponse.json({ ok: true })
}
