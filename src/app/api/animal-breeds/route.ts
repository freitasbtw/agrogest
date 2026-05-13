import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import { animalBreedInputSchema } from "@/lib/schemas/agro"
import type { AnimalBreedInsert } from "@/lib/supabase/database.types"
import { writeLog } from "@/lib/supabase/logger"
import {
  animalBreedsMigrationMessage,
  isMissingSupabaseTable,
} from "@/lib/supabase/errors"

export async function GET(): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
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

  writeLog({ action: "create", resourceType: "animal_breed", resourceId: data.id, resourceName: data.name, userId: context.user.id })

  return NextResponse.json({ breed: data }, { status: 201 })
}
