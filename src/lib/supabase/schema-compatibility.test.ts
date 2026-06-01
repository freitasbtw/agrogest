import { describe, expect, it } from "vitest"

import {
  expectedLatestSupabaseMigration,
  expectedSupabaseMigrations,
  remoteSchemaFallbacks,
} from "./schema-compatibility"

describe("schema compatibility catalog", () => {
  it("mantem a ultima migration esperada explicita", () => {
    expect(expectedLatestSupabaseMigration).toBe(
      "20260531120000_fix_expense_owner_uuid_aggregate"
    )
  })

  it("cataloga fallbacks com migration de remocao", () => {
    for (const fallback of remoteSchemaFallbacks) {
      expect(expectedSupabaseMigrations).toContain(fallback.requiredMigration)
      expect(fallback.removeWhen.length).toBeGreaterThan(0)
    }
  })
})
