import { createHash, randomBytes } from "crypto"

import {
  normalizePermissionScopes,
  normalizeWritablePermissionScopes,
  type FarmPermissionScope,
} from "@/lib/domain/farm-permissions"

export function createInvitationToken(): string {
  return randomBytes(32).toString("base64url")
}

export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}

export function normalizeInvitationPermissions(
  readPermissions: readonly string[],
  writePermissions: readonly string[]
): {
  readPermissions: FarmPermissionScope[]
  writePermissions: FarmPermissionScope[]
} {
  const normalizedRead = normalizePermissionScopes(readPermissions)
  const normalizedWrite = normalizeWritablePermissionScopes(
    normalizedRead,
    writePermissions
  )

  return {
    readPermissions: normalizedRead,
    writePermissions: normalizedWrite,
  }
}
