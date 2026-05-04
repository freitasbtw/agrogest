import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalInputSchema } from "@/lib/schemas/agro"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { AnimalInsert, AnimalSpecies } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"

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
  if (!farmId) {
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

async function userOwnsLot(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  userId: string,
  lotId: string | null | undefined
): Promise<boolean> {
  if (!lotId) {
    return true
  }

  const { data, error } = await supabase
    .from("animal_lots")
    .select("id")
    .eq("id", lotId)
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

export async function GET(): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
    return context.response
  }

  const { data, error } = await context.supabase
    .from("animals")
    .select("*")
    .eq("user_id", context.user.id)
    .eq("is_active", true)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return jsonError("Nao foi possivel listar os animais.", 500)
  }

  return NextResponse.json({ animals: data })
}

export async function POST(
  request: Request
): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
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
    userOwnsLot(context.supabase, context.user.id, parsed.data.lot_id),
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
