import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import {
  cleanSearchTerm,
  paginationFromSearchParams,
  paginationMeta,
} from "@/lib/api/pagination"
import { animalBreedInputSchema, animalSpecies } from "@/lib/schemas/agro"
import type { AnimalSpecies } from "@/lib/supabase/database.types"
import type { AnimalBreedInsert } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"
import {
  animalBreedsMigrationMessage,
  isMissingSupabaseTable,
} from "@/lib/supabase/errors"

export async function GET(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const url = new URL(request.url)
  const pagination = paginationFromSearchParams(url.searchParams)
  const search = cleanSearchTerm(url.searchParams.get("q"))
  const species = url.searchParams.get("species")
  let query = context.supabase
    .from("animal_breeds")
    .select("*", { count: "exact" })
    .eq("user_id", context.user.id)

  if (search) {
    query = query.ilike("name", `%${search}%`)
  }

  if (species && animalSpecies.includes(species as AnimalSpecies)) {
    query = query.eq("species", species as AnimalSpecies)
  }

  const { count, data, error } = await query
    .order("species", { ascending: true })
    .order("name", { ascending: true })
    .range(pagination.from, pagination.to)

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_breeds")
        ? animalBreedsMigrationMessage()
        : "Nao foi possivel listar as racas.",
      500
    )
  }

  return NextResponse.json({
    breeds: data,
    pagination: paginationMeta(count, pagination),
  })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = animalBreedInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da raca invalidos.", 422, zodIssues(parsed.error))
  }

  const insertPayload: AnimalBreedInsert = {
    ...parsed.data,
    user_id: context.user.id,
  }

  const { data, error } = await context.supabase
    .from("animal_breeds")
    .insert(insertPayload)
    .select("*")
    .single()

  if (error) {
    return jsonError(
      error.code === "23505"
        ? "Ja existe uma raca com esse nome para a especie selecionada."
        : "Nao foi possivel criar a raca.",
      error.code === "23505" ? 409 : 500
    )
  }

  revalidatePath("/settings")
  revalidatePath("/animals")
  revalidatePath("/dashboard")
  revalidatePath("/management")

  writeLog({ action: "create", resourceType: "animal_breed", resourceId: data.id, resourceName: data.name, userId: context.user.id })

  return NextResponse.json({ breed: data }, { status: 201 })
}
