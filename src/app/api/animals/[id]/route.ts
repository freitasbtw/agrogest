import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { z } from "zod"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
  userOwnsAnimalLot,
  userOwnsBreedForSpecies,
  userOwnsFarm,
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
    .eq("user_id", auth.user.id)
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
    .select("breed_id,species")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .single()

  if (currentError) {
    return jsonError("Animal nao encontrado.", 404)
  }

  const effectiveBreedId = parsed.data.breed_id ?? currentAnimal.breed_id
  const effectiveSpecies = parsed.data.species ?? currentAnimal.species

  if (!effectiveBreedId) {
    return jsonError("Informe uma raca cadastrada para o animal.", 422)
  }

  const [ownsFarm, ownsBreed, ownsLot] = await Promise.all([
    userOwnsFarm(auth.supabase, auth.user.id, parsed.data.farm_id),
    userOwnsBreedForSpecies(
      auth.supabase,
      auth.user.id,
      effectiveBreedId,
      effectiveSpecies
    ),
    userOwnsAnimalLot(auth.supabase, auth.user.id, parsed.data.lot_id),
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

  const updatePayload: AnimalUpdate = parsed.data

  const { data, error } = await auth.supabase
    .from("animals")
    .update(updatePayload)
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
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
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "update", resourceType: "animal", resourceId: data.id, resourceName: data.tag, userId: auth.user.id })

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

  const { error } = await auth.supabase
    .from("animals")
    .delete()
    .eq("id", id.data)
    .eq("user_id", auth.user.id)

  if (error) {
    return jsonError("Nao foi possivel remover o animal.", 500)
  }

  revalidatePath("/dashboard")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "delete", resourceType: "animal", resourceId: id.data, userId: auth.user.id })

  return NextResponse.json({ ok: true })
}
