import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError, readJson, rpcErrorMessage, rpcErrorStatus, zodIssues } from "@/lib/api"
import {
  cleanSearchTerm,
  paginationFromSearchParams,
  paginationMeta,
} from "@/lib/api/pagination"
import { writeLog } from "@/lib/supabase/logger"
import {
  animalLotCreateResponseSchema,
  animalLotCreateSchema,
  animalSpecies,
} from "@/lib/schemas/agro"
import type { AnimalSpecies } from "@/lib/supabase/database.types"
import {
  atomicOperationsMigrationMessage,
  animalLotsMigrationMessage,
  isMissingSupabaseFunction,
  isMissingSupabaseTable,
} from "@/lib/supabase/errors"

export async function GET(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const url = new URL(request.url)
  const pagination = paginationFromSearchParams(url.searchParams)
  const farmId = url.searchParams.get("farmId")
  const search = cleanSearchTerm(url.searchParams.get("q"))
  const species = url.searchParams.get("species")
  let query = context.supabase
    .from("animal_lots")
    .select("*", { count: "exact" })
    .eq("user_id", context.user.id)

  if (search) {
    query = query.ilike("name", `%${search}%`)
  }

  if (farmId) {
    query = query.eq("farm_id", farmId)
  }

  if (species && animalSpecies.includes(species as AnimalSpecies)) {
    query = query.eq("species", species as AnimalSpecies)
  }

  const { count, data, error } = await query
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(pagination.from, pagination.to)

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Nao foi possivel listar os lotes de animais.",
      500
    )
  }

  return NextResponse.json({
    lots: data,
    pagination: paginationMeta(count, pagination),
  })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = animalLotCreateSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados do lote invalidos.", 422, zodIssues(parsed.error))
  }

  const { data, error } = await context.supabase.rpc(
    "create_animal_lot_with_animals",
    {
      p_age_range: parsed.data.age_range,
      p_breed_id: parsed.data.breed_id,
      p_entry_date: parsed.data.entry_date,
      p_entry_type: parsed.data.entry_type,
      p_entry_weight_kg: parsed.data.entry_weight_kg,
      p_farm_id: parsed.data.farm_id ?? null,
      p_gta: parsed.data.gta ?? null,
      p_health_status: parsed.data.health_status,
      p_invoice_number: parsed.data.invoice_number ?? null,
      p_name: parsed.data.name,
      p_price_per_kg: parsed.data.price_per_kg,
      p_quantity: parsed.data.quantity,
      p_sex: parsed.data.sex,
      p_species: parsed.data.species,
    }
  )

  if (error) {
    return jsonError(
      isMissingSupabaseFunction(error, "create_animal_lot_with_animals")
        ? atomicOperationsMigrationMessage()
        : rpcErrorMessage(error, "Nao foi possivel criar o lote de animais."),
      isMissingSupabaseFunction(error, "create_animal_lot_with_animals")
        ? 500
        : rpcErrorStatus(error)
    )
  }

  const response = animalLotCreateResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou um lote em formato inesperado.", 500)
  }

  revalidatePath("/dashboard")
  revalidatePath("/animals")
  revalidatePath("/losses")

  writeLog({ action: "create", resourceType: "animal_lot", resourceId: response.data.lot.id, resourceName: response.data.lot.name, userId: context.user.id })

  return NextResponse.json(response.data, { status: 201 })
}
