import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError } from "@/lib/api"
import {
  normalizePermissionScopes,
  normalizeWritablePermissionScopes,
  type FarmPermissionScope,
} from "@/lib/domain/farm-permissions"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { AnimalSpecies, FarmMember } from "@/lib/supabase/database.types"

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

function membershipCanRead(
  membership: Pick<FarmMember, "read_permissions" | "role">,
  scope: FarmPermissionScope
): boolean {
  return (
    membership.role === "owner" ||
    normalizePermissionScopes(membership.read_permissions).includes(scope)
  )
}

function membershipCanWrite(
  membership: Pick<
    FarmMember,
    "read_permissions" | "role" | "write_permissions"
  >,
  scope: FarmPermissionScope
): boolean {
  return (
    membership.role === "owner" ||
    normalizeWritablePermissionScopes(
      membership.read_permissions,
      membership.write_permissions
    ).includes(scope)
  )
}

async function getFarmMembership(
  supabase: ApiSupabaseClient,
  userId: string,
  farmId: string
) {
  const { data, error } = await supabase
    .from("farm_members")
    .select("farm_id,owner_user_id,read_permissions,role,user_id,write_permissions")
    .eq("farm_id", farmId)
    .eq("user_id", userId)
    .maybeSingle()

  if (error) {
    return null
  }

  return data
}

export async function resolveFarmAccess(
  supabase: ApiSupabaseClient,
  userId: string,
  farmId: string | null | undefined,
  scope: FarmPermissionScope,
  mode: "read" | "write"
): Promise<{ farmId: string | null; ownerUserId: string } | null> {
  if (!farmId) {
    return { farmId: null, ownerUserId: userId }
  }

  const { data: farm, error } = await supabase
    .from("farms")
    .select("id,user_id")
    .eq("id", farmId)
    .maybeSingle()

  if (error || !farm) {
    return null
  }

  if (farm.user_id === userId) {
    return { farmId: farm.id, ownerUserId: farm.user_id }
  }

  const membership = await getFarmMembership(supabase, userId, farm.id)
  const allowed =
    membership !== null &&
    (mode === "read"
      ? membershipCanRead(membership, scope)
      : membershipCanWrite(membership, scope))

  return allowed ? { farmId: farm.id, ownerUserId: farm.user_id } : null
}

export async function resolveLotAccess(
  supabase: ApiSupabaseClient,
  userId: string,
  lotId: string | null | undefined,
  scope: FarmPermissionScope,
  mode: "read" | "write"
): Promise<{ farmId: string | null; ownerUserId: string } | null> {
  if (!lotId) {
    return { farmId: null, ownerUserId: userId }
  }

  const { data: lot, error } = await supabase
    .from("animal_lots")
    .select("farm_id,user_id")
    .eq("id", lotId)
    .maybeSingle()

  if (error || !lot) {
    return null
  }

  if (!lot.farm_id) {
    return lot.user_id === userId ? { farmId: null, ownerUserId: userId } : null
  }

  return resolveFarmAccess(supabase, userId, lot.farm_id, scope, mode)
}

export async function resolveAnimalAccess(
  supabase: ApiSupabaseClient,
  userId: string,
  animalId: string,
  scope: FarmPermissionScope,
  mode: "read" | "write"
): Promise<{ farmId: string | null; ownerUserId: string } | null> {
  const { data: animal, error } = await supabase
    .from("animals")
    .select("farm_id,lot_id,user_id")
    .eq("id", animalId)
    .maybeSingle()

  if (error || !animal) {
    return null
  }

  if (animal.farm_id) {
    return resolveFarmAccess(supabase, userId, animal.farm_id, scope, mode)
  }

  if (animal.lot_id) {
    return resolveLotAccess(supabase, userId, animal.lot_id, scope, mode)
  }

  return animal.user_id === userId ? { farmId: null, ownerUserId: userId } : null
}

export async function resolveExpenseAccess(
  supabase: ApiSupabaseClient,
  userId: string,
  expenseId: string,
  mode: "read" | "write"
): Promise<{ farmId: string | null; ownerUserId: string } | null> {
  const { data: allocation, error } = await supabase
    .from("expense_allocations")
    .select("lot_id")
    .eq("expense_id", expenseId)
    .limit(1)
    .maybeSingle()

  if (error || !allocation) {
    const { data: expense } = await supabase
      .from("expenses")
      .select("user_id")
      .eq("id", expenseId)
      .maybeSingle()

    return expense?.user_id === userId
      ? { farmId: null, ownerUserId: userId }
      : null
  }

  return resolveLotAccess(supabase, userId, allocation.lot_id, "expenses", mode)
}

export async function resolveSaleAccess(
  supabase: ApiSupabaseClient,
  userId: string,
  saleId: string,
  mode: "read" | "write"
): Promise<{ farmId: string | null; ownerUserId: string } | null> {
  const { data: sale, error } = await supabase
    .from("lot_sales")
    .select("lot_id")
    .eq("id", saleId)
    .maybeSingle()

  if (error || !sale) {
    return null
  }

  return resolveLotAccess(supabase, userId, sale.lot_id, "sales", mode)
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
