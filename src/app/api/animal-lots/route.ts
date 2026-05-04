import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, rpcErrorMessage, rpcErrorStatus, zodIssues } from "@/lib/api"
import { writeLog } from "@/lib/supabase/logger"
import {
  animalLotCreateResponseSchema,
  animalLotCreateSchema,
} from "@/lib/schemas/agro"
import {
  atomicOperationsMigrationMessage,
  animalLotsMigrationMessage,
  isMissingSupabaseFunction,
  isMissingSupabaseTable,
} from "@/lib/supabase/errors"
import { createSupabaseServerClient } from "@/lib/supabase/server"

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

export async function GET(): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
    return context.response
  }

  const { data, error } = await context.supabase
    .from("animal_lots")
    .select("*")
    .eq("user_id", context.user.id)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Nao foi possivel listar os lotes de animais.",
      500
    )
  }

  return NextResponse.json({ lots: data })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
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
