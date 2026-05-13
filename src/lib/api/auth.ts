import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError } from "@/lib/api"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { AnimalSpecies } from "@/lib/supabase/database.types"

export type ApiSupabaseClient = NonNullable<
  Awaited<ReturnType<typeof createSupabaseServerClient>>
>

export type AuthenticatedApiContext = {
  supabase: ApiSupabaseClient
  user: User
}

export type AuthenticatedApiContextResult =
  | AuthenticatedApiContext
  | { response: NextResponse }

export async function getAuthenticatedApiContext(): Promise<AuthenticatedApiContextResult> {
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

export function isApiErrorResponse(
  context: AuthenticatedApiContextResult
): context is { response: NextResponse } {
  return "response" in context
}

export async function userOwnsFarm(
  supabase: ApiSupabaseClient,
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

export async function userOwnsAnimalLot(
  supabase: ApiSupabaseClient,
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

export async function userOwnsBreedForSpecies(
  supabase: ApiSupabaseClient,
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
