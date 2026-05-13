import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
  userOwnsAnimalLot,
  userOwnsBreedForSpecies,
  userOwnsFarm,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import {
  cleanSearchTerm,
  paginationFromSearchParams,
  paginationMeta,
} from "@/lib/api/pagination"
import { animalInputSchema, animalSpecies } from "@/lib/schemas/agro"
import type { AnimalInsert, AnimalSpecies } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"

export async function GET(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const url = new URL(request.url)
  const pagination = paginationFromSearchParams(url.searchParams)
  const search = cleanSearchTerm(url.searchParams.get("q"))
  const lotId = url.searchParams.get("lotId")
  const species = url.searchParams.get("species")
  let query = context.supabase
    .from("animals")
    .select("*", { count: "exact" })
    .eq("user_id", context.user.id)
    .eq("is_active", true)

  if (search) {
    query = query.or(`tag.ilike.%${search}%,dia.ilike.%${search}%`)
  }

  if (lotId) {
    query = query.eq("lot_id", lotId)
  }

  if (species && animalSpecies.includes(species as AnimalSpecies)) {
    query = query.eq("species", species as AnimalSpecies)
  }

  const { count, data, error } = await query
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(pagination.from, pagination.to)

  if (error) {
    return jsonError("Nao foi possivel listar os animais.", 500)
  }

  return NextResponse.json({
    animals: data,
    pagination: paginationMeta(count, pagination),
  })
}

export async function POST(
  request: Request
): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = animalInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados do animal invalidos.", 422, zodIssues(parsed.error))
  }

  const [ownsFarm, ownsBreed, ownsLot] = await Promise.all([
    userOwnsFarm(context.supabase, context.user.id, parsed.data.farm_id),
    userOwnsBreedForSpecies(
      context.supabase,
      context.user.id,
      parsed.data.breed_id,
      parsed.data.species
    ),
    userOwnsAnimalLot(context.supabase, context.user.id, parsed.data.lot_id),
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

  const insertPayload: AnimalInsert = {
    ...parsed.data,
    user_id: context.user.id,
  }

  const { data, error } = await context.supabase
    .from("animals")
    .insert(insertPayload)
    .select("*")
    .single()

  if (error) {
    return jsonError(
      error.code === "23505"
        ? "Ja existe um animal com esse DIA."
        : "Nao foi possivel criar o animal.",
      error.code === "23505" ? 409 : 500
    )
  }

  revalidatePath("/dashboard")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "create", resourceType: "animal", resourceId: data.id, resourceName: data.tag, userId: context.user.id })

  return NextResponse.json({ animal: data }, { status: 201 })
}
