import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { z } from "zod"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
  resolveAnimalAccess,
  resolveFarmAccess,
  resolveLotAccess,
  userOwnsBreedForSpecies,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalUpdateSchema } from "@/lib/schemas/agro"
import type { AnimalUpdate } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"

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
    return jsonError("Identificador de animal invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const { data, error } = await auth.supabase
    .from("animals")
    .select("*")
    .eq("id", id.data)
    .single()

  if (error) {
    return jsonError("Animal nao encontrado.", 404)
  }

  return NextResponse.json({ animal: data })
}

export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de animal invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const body = await readJson(request)
  const parsed = animalUpdateSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados do animal invalidos.", 422, zodIssues(parsed.error))
  }

  if (Object.keys(parsed.data).length === 0) {
    return jsonError("Nenhum campo informado.", 400)
  }

  const { data: currentAnimal, error: currentError } = await auth.supabase
    .from("animals")
    .select("breed_id,farm_id,lot_id,species,user_id")
    .eq("id", id.data)
    .single()

  if (currentError) {
    return jsonError("Animal nao encontrado.", 404)
  }

  const currentAccess = await resolveAnimalAccess(
    auth.supabase,
    auth.user.id,
    id.data,
    "animals",
    "write"
  )

  if (!currentAccess) {
    return jsonError("Sem permissao para editar este animal.", 403)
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
      : currentAnimal.farm_id
        ? await resolveFarmAccess(
            auth.supabase,
            auth.user.id,
            currentAnimal.farm_id,
            "animals",
            "write"
          )
        : currentAccess
  const targetLotAccess =
    parsed.data.lot_id !== undefined
      ? await resolveLotAccess(
          auth.supabase,
          auth.user.id,
          parsed.data.lot_id,
          "animals",
          "write"
        )
      : currentAnimal.lot_id
        ? await resolveLotAccess(
            auth.supabase,
            auth.user.id,
            currentAnimal.lot_id,
            "animals",
            "write"
          )
        : currentAccess
  const ownerUserId =
    targetFarmAccess?.ownerUserId ??
    targetLotAccess?.ownerUserId ??
    currentAccess.ownerUserId

  const effectiveBreedId = parsed.data.breed_id ?? currentAnimal.breed_id
  const effectiveSpecies = parsed.data.species ?? currentAnimal.species

  if (!effectiveBreedId) {
    return jsonError("Informe uma raca cadastrada para o animal.", 422)
  }

  const [ownsFarm, ownsBreed, ownsLot] = await Promise.all([
    Promise.resolve(Boolean(targetFarmAccess)),
    userOwnsBreedForSpecies(
      auth.supabase,
      ownerUserId,
      effectiveBreedId,
      effectiveSpecies
    ),
    Promise.resolve(Boolean(targetLotAccess)),
  ])

  if (!ownsFarm) {
    return jsonError("Fazenda nao pertence a conta atual.", 403)
  }

  if (!ownsBreed) {
    return jsonError("Raca nao pertence a conta atual ou nao combina com a especie.", 403)
  }

  if (!ownsLot) {
    return jsonError("Lote nao pertence a conta atual.", 403)
  }

  const updatePayload: AnimalUpdate = { ...parsed.data, user_id: ownerUserId }

  const { data, error } = await auth.supabase
    .from("animals")
    .update(updatePayload)
    .eq("id", id.data)
    .select("*")
    .single()

  if (error) {
    return jsonError(
      error.code === "23505"
        ? "Ja existe um animal com esse DIA."
        : "Nao foi possivel atualizar o animal.",
      error.code === "23505" ? 409 : 500
    )
  }

  revalidatePath("/dashboard")

  revalidatePath("/management")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "update", actorUserId: auth.user.id, farmId: data.farm_id, resourceType: "animal", resourceId: data.id, resourceName: data.tag, userId: data.user_id })

  return NextResponse.json({ animal: data })
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de animal invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const access = await resolveAnimalAccess(
    auth.supabase,
    auth.user.id,
    id.data,
    "animals",
    "write"
  )

  if (!access) {
    return jsonError("Sem permissao para remover este animal.", 403)
  }

  const { error } = await auth.supabase
    .from("animals")
    .delete()
    .eq("id", id.data)

  if (error) {
    return jsonError("Nao foi possivel remover o animal.", 500)
  }

  revalidatePath("/dashboard")

  revalidatePath("/management")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "delete", actorUserId: auth.user.id, farmId: access.farmId, resourceType: "animal", resourceId: id.data, userId: access.ownerUserId })

  return NextResponse.json({ ok: true })
}
