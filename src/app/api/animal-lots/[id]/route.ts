import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"
import { z } from "zod"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalLotUpdateSchema } from "@/lib/schemas/agro"
import { writeLog } from "@/lib/supabase/logger"
import type { AnimalLotUpdate, AnimalSpecies } from "@/lib/supabase/database.types"
import {
  animalLotsMigrationMessage,
  isMissingSupabaseTable,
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

async function userOwnsFarm(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  userId: string,
  farmId: string | null | undefined
): Promise<boolean> {
  if (farmId === undefined || farmId === null) {
    return true
  }

  const { data, error } = await supabase
    .from("farms")
    .select("id")
    .eq("id", farmId)
    .eq("user_id", userId)
    .maybeSingle()

  return !error && data !== null
}

async function userOwnsBreedForSpecies(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  userId: string,
  breedId: string,
  species: AnimalSpecies
): Promise<boolean> {
  const { data, error } = await supabase
    .from("animal_breeds")
    .select("id")
    .eq("id", breedId)
    .eq("user_id", userId)
    .eq("species", species)
    .maybeSingle()

  return !error && data !== null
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

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const { data, error } = await auth.supabase
    .from("animal_lots")
    .select("*")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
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

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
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
    .select("breed_id,species")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .single()

  if (currentError) {
    return jsonError(
      isMissingSupabaseTable(currentError, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Lote nao encontrado.",
      isMissingSupabaseTable(currentError, "animal_lots") ? 500 : 404
    )
  }

  const effectiveBreedId = parsed.data.breed_id ?? currentLot.breed_id
  const effectiveSpecies = parsed.data.species ?? currentLot.species

  const [ownsFarm, ownsBreed] = await Promise.all([
    userOwnsFarm(auth.supabase, auth.user.id, parsed.data.farm_id),
    userOwnsBreedForSpecies(
      auth.supabase,
      auth.user.id,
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

  const updatePayload: AnimalLotUpdate = parsed.data

  const { data, error } = await auth.supabase
    .from("animal_lots")
    .update(updatePayload)
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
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
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "update", resourceType: "animal_lot", resourceId: data.id, resourceName: data.name, userId: auth.user.id })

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

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const { count: linkedAnimalsCount, error: linkedAnimalsError } = await auth.supabase
    .from("animals")
    .select("id", { count: "exact", head: true })
    .eq("lot_id", id.data)
    .eq("user_id", auth.user.id)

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
    .eq("user_id", auth.user.id)

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Nao foi possivel remover o lote.",
      500
    )
  }

  revalidatePath("/dashboard")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "delete", resourceType: "animal_lot", resourceId: id.data, userId: auth.user.id })

  return NextResponse.json({ ok: true })
}
