import { cache } from "react"
import { redirect } from "next/navigation"

import {
  farmPermissionHref,
  farmPermissionScopes,
  editorWritablePermissionScopes,
  normalizePermissionScopes,
  normalizeWritablePermissionScopes,
  type FarmPermissionScope,
} from "@/lib/domain/farm-permissions"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { FarmMember } from "@/lib/supabase/database.types"

export type FarmAccessProfile = {
  canRead: (scope: FarmPermissionScope) => boolean
  canWrite: (scope: FarmPermissionScope) => boolean
  isRestricted: boolean
  memberships: FarmMember[]
  readableScopes: FarmPermissionScope[]
  userId: string | null
  writableScopes: FarmPermissionScope[]
}

export function canAccessAnyFarmScope(
  profile: Pick<FarmAccessProfile, "canRead" | "isRestricted">,
  scopes: readonly FarmPermissionScope[]
): boolean {
  return !profile.isRestricted || scopes.some((scope) => profile.canRead(scope))
}

const unrestrictedWritableScopes = editorWritablePermissionScopes()

const unrestrictedProfile: FarmAccessProfile = {
  canRead: () => true,
  canWrite: (scope) => unrestrictedWritableScopes.includes(scope),
  isRestricted: false,
  memberships: [],
  readableScopes: [...farmPermissionScopes],
  userId: null,
  writableScopes: unrestrictedWritableScopes,
}

function isMissingRelationError(error: { code?: string; message?: string }) {
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.message?.includes("farm_members") === true
  )
}

function fullOwnerMembership(membership: FarmMember): boolean {
  return membership.role === "owner"
}

function scopesForMemberships(
  memberships: FarmMember[],
  key: "read_permissions" | "write_permissions"
): FarmPermissionScope[] {
  if (memberships.some(fullOwnerMembership)) {
    return [...farmPermissionScopes]
  }

  const readScopes = memberships.flatMap((membership) =>
    normalizePermissionScopes(membership.read_permissions)
  )

  if (key === "read_permissions") {
    return normalizePermissionScopes(readScopes)
  }

  const writeScopes = memberships.flatMap((membership) =>
    normalizeWritablePermissionScopes(
      membership.read_permissions,
      membership.write_permissions
    )
  )

  return normalizeWritablePermissionScopes(readScopes, writeScopes)
}

export const getFarmAccessProfile = cache(
  async (): Promise<FarmAccessProfile> => {
    const supabase = await createSupabaseServerClient()

    if (supabase === null) {
      return unrestrictedProfile
    }

    const { data, error } = await supabase.auth.getClaims()
    const userId = data?.claims.sub

    if (error || !userId) {
      return { ...unrestrictedProfile, userId: null }
    }

    const [ownFarmsResult, membershipsResult] = await Promise.all([
      supabase
        .from("farms")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
      supabase
        .from("farm_members")
        .select(
          "created_at,display_name,email,farm_id,id,owner_user_id,read_permissions,role,updated_at,user_id,write_permissions"
        )
        .eq("user_id", userId),
    ])

    const memberships = membershipsResult.error
      ? isMissingRelationError(membershipsResult.error)
        ? []
        : []
      : membershipsResult.data ?? []

    const hasOwnFarms = (ownFarmsResult.count ?? 0) > 0
    const isRestricted = !hasOwnFarms && memberships.length > 0

    if (!isRestricted) {
      return {
        ...unrestrictedProfile,
        memberships,
        userId,
      }
    }

    const readableScopes = scopesForMemberships(memberships, "read_permissions")
    const writableScopes = scopesForMemberships(memberships, "write_permissions")
    const readableScopeSet = new Set(readableScopes)
    const writableScopeSet = new Set(writableScopes)

    return {
      canRead: (scope) => readableScopeSet.has(scope),
      canWrite: (scope) => writableScopeSet.has(scope),
      isRestricted,
      memberships,
      readableScopes,
      userId,
      writableScopes,
    }
  }
)

export async function requireFarmPageAccess(
  scope: FarmPermissionScope
): Promise<FarmAccessProfile> {
  const profile = await getFarmAccessProfile()

  if (!profile.isRestricted || profile.canRead(scope)) {
    return profile
  }

  const fallbackScope =
    profile.readableScopes.find((candidate) => candidate !== scope) ?? "dashboard"

  redirect(farmPermissionHref[fallbackScope])
}

export async function requireAnyFarmPageAccess(
  scopes: readonly FarmPermissionScope[]
): Promise<FarmAccessProfile> {
  const profile = await getFarmAccessProfile()

  if (canAccessAnyFarmScope(profile, scopes)) {
    return profile
  }

  const fallbackScope =
    profile.readableScopes.find((candidate) => !scopes.includes(candidate)) ??
    profile.readableScopes[0] ??
    "dashboard"

  redirect(farmPermissionHref[fallbackScope])
}
