import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalBreedInputSchema } from "@/lib/schemas/agro"
import type { AnimalBreedInsert } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"
import {
  animalBreedsMigrationMessage,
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
    .from("animal_breeds")
    .select("*")
    .eq("user_id", context.user.id)
    .order("species", { ascending: true })
    .order("name", { ascending: true })

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "animal_breeds")
        ? animalBreedsMigrationMessage()
        : "Nao foi possivel listar as racas.",
      500
    )
  }

  return NextResponse.json({ breeds: data })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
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

  writeLog({ action: "create", resourceType: "animal_breed", resourceId: data.id, resourceName: data.name, userId: context.user.id })

  return NextResponse.json({ breed: data }, { status: 201 })
}
