import { describe, expect, it } from "vitest"

import {
  editorPermissionScopes,
  editorWritablePermissionScopes,
  farmPermissionScopes,
  normalizePermissionScopes,
  normalizeWritablePermissionScopes,
} from "@/lib/domain/farm-permissions"

describe("farm permissions", () => {
  it("keeps scopes ordered and drops unknown values", () => {
    expect(
      normalizePermissionScopes(["sales", "unknown", "dashboard", "sales"])
    ).toEqual(["dashboard", "sales"])
  })

  it("keeps write scopes inside readable and writable screens", () => {
    expect(
      normalizeWritablePermissionScopes(
        ["dashboard", "animals", "sales"],
        ["dashboard", "animals", "sales", "settings"]
      )
    ).toEqual(["animals", "sales"])
  })

  it("does not treat readonly screens as editor scopes", () => {
    expect(editorPermissionScopes()).toEqual([...farmPermissionScopes])
    expect(editorWritablePermissionScopes()).not.toContain("dashboard")
    expect(editorWritablePermissionScopes()).not.toContain("analytics")
    expect(editorWritablePermissionScopes()).not.toContain("audit")
  })
})
