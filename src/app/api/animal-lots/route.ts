import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalLotCreateSchema } from "@/lib/schemas/agro"
import type {
  AnimalInsert,
  AnimalLotInsert,
  AnimalSpecies,
} from "@/lib/supabase/database.types"
import {
  animalLotsMigrationMessage,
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

function generatedAnimalTag(lotName: string, index: number): string {
  const suffix = String(index + 1).padStart(3, "0")
  const base = lotName.trim().replace(/\s+/g, "-").slice(0, 72)
  return `${base || "lote"}-${suffix}`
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

  const [ownsFarm, ownsBreed] = await Promise.all([
    userOwnsFarm(context.supabase, context.user.id, parsed.data.farm_id),
    userOwnsBreedForSpecies(
      context.supabase,
      context.user.id,
      parsed.data.breed_id,
      parsed.data.species
    ),
  ])

  if (!ownsFarm) {
    return jsonError("Fazenda nao pertence a conta atual.", 403)
  }

  if (!ownsBreed) {
    return jsonError("Raca nao pertence a conta atual ou nao combina com a especie.", 403)
  }

  const lotInput = {
    age_range: parsed.data.age_range,
    breed_id: parsed.data.breed_id,
    entry_date: parsed.data.entry_date,
    entry_type: parsed.data.entry_type,
    entry_weight_kg: parsed.data.entry_weight_kg,
    farm_id: parsed.data.farm_id,
    gta: parsed.data.gta,
    health_status: parsed.data.health_status,
    invoice_number: parsed.data.invoice_number,
    name: parsed.data.name,
    price_per_kg: parsed.data.price_per_kg,
    quantity: parsed.data.quantity,
    sex: parsed.data.sex,
    species: parsed.data.species,
  }
  const insertPayload: AnimalLotInsert = {
    ...lotInput,
    initial_quantity: lotInput.quantity,
    user_id: context.user.id,
  }

  const { data, error } = await context.supabase
    .from("animal_lots")
    .insert(insertPayload)
    .select("*")
    .single()

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_lots")
        ? animalLotsMigrationMessage()
        : "Nao foi possivel criar o lote de animais.",
      500
    )
  }

  const animalPayloads: AnimalInsert[] = Array.from(
    { length: lotInput.quantity },
    (_, index) => ({
      age_range: lotInput.age_range,
      breed_id: lotInput.breed_id,
      dia: null,
      entry_date: lotInput.entry_date,
      entry_type: lotInput.entry_type,
      farm_id: lotInput.farm_id,
      gta: lotInput.gta,
      health_status: lotInput.health_status,
      invoice_number: lotInput.invoice_number,
      lot_id: data.id,
      price_per_kg: lotInput.price_per_kg,
      species: lotInput.species,
      tag: generatedAnimalTag(lotInput.name, index),
      user_id: context.user.id,
      weight_kg: lotInput.entry_weight_kg,
    })
  )

  const { data: animals, error: animalsError } = await context.supabase
    .from("animals")
    .insert(animalPayloads)
    .select("*")

  if (animalsError) {
    return jsonError(
      "O lote foi criado, mas nao foi possivel gerar os animais individuais.",
      500
    )
  }

  revalidatePath("/dashboard")
  revalidatePath("/animals")
  revalidatePath("/losses")

  return NextResponse.json({ animals, lot: data }, { status: 201 })
}
