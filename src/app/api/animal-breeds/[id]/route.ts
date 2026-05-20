import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { z } from "zod"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
  type ApiSupabaseClient,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalBreedUpdateSchema } from "@/lib/schemas/agro"
import type { AnimalBreedUpdate } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"
import {
  animalBreedsMigrationMessage,
  isMissingSupabaseTable,
} from "@/lib/supabase/errors"

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
}

async function breedIsInUse(
  supabase: ApiSupabaseClient,
  userId: string,
  breedId: string
): Promise<boolean> {
  const [animalsResult, lotsResult] = await Promise.all([
    supabase
      .from("animals")
      .select("id")
      .eq("breed_id", breedId)
      .eq("user_id", userId)
      .limit(1),
    supabase
      .from("animal_lots")
      .select("id")
      .eq("breed_id", breedId)
      .eq("user_id", userId)
      .limit(1),
  ])

  return Boolean(animalsResult.data?.length || lotsResult.data?.length)
}

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de raca invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const { data, error } = await auth.supabase
    .from("animal_breeds")
    .select("*")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .single()

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_breeds")
        ? animalBreedsMigrationMessage()
        : "Raca nao encontrada.",
      isMissingSupabaseTable(error, "animal_breeds") ? 500 : 404
    )
  }

  return NextResponse.json({ breed: data })
}

export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de raca invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const body = await readJson(request)
  const parsed = animalBreedUpdateSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da raca invalidos.", 422, zodIssues(parsed.error))
  }

  if (Object.keys(parsed.data).length === 0) {
    return jsonError("Nenhum campo informado.", 400)
  }

  if (parsed.data.species) {
    const { data: currentBreed, error: currentError } = await auth.supabase
      .from("animal_breeds")
      .select("species")
      .eq("id", id.data)
      .eq("user_id", auth.user.id)
      .single()

    if (currentError) {
      return jsonError("Raca nao encontrada.", 404)
    }

    if (
      parsed.data.species !== currentBreed.species &&
      (await breedIsInUse(auth.supabase, auth.user.id, id.data))
    ) {
      return jsonError("Nao e possivel alterar a especie de uma raca em uso.", 409)
    }
  }

  const updatePayload: AnimalBreedUpdate = parsed.data
  const { data, error } = await auth.supabase
    .from("animal_breeds")
    .update(updatePayload)
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .select("*")
    .single()

  if (error) {
    return jsonError(
      error.code === "23505"
        ? "Ja existe uma raca com esse nome para a especie selecionada."
        : "Nao foi possivel atualizar a raca.",
      error.code === "23505" ? 409 : 500
    )
  }

  revalidatePath("/settings")
  revalidatePath("/animals")
  revalidatePath("/dashboard")
  revalidatePath("/management")

  writeLog({ action: "update", resourceType: "animal_breed", resourceId: data.id, resourceName: data.name, userId: auth.user.id })

  return NextResponse.json({ breed: data })
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de raca invalido.", 400)
  }

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const { error } = await auth.supabase
    .from("animal_breeds")
    .delete()
    .eq("id", id.data)
    .eq("user_id", auth.user.id)

  if (error) {
    return jsonError(
      error.code === "23503"
        ? "Nao e possivel remover uma raca em uso."
        : "Nao foi possivel remover a raca.",
      error.code === "23503" ? 409 : 500
    )
  }

  revalidatePath("/settings")
  revalidatePath("/animals")
  revalidatePath("/dashboard")
  revalidatePath("/management")

  writeLog({ action: "delete", resourceType: "animal_breed", resourceId: id.data, userId: auth.user.id })

  return NextResponse.json({ ok: true })
}
