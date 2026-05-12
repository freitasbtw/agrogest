import { beforeEach, describe, expect, it, vi } from "vitest"

import { writeLog } from "@/lib/supabase/logger"

const { createSupabaseServerClientMock } = vi.hoisted(() => ({
  createSupabaseServerClientMock: vi.fn(),
}))

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock,
}))

async function flushPromises(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

describe("writeLog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("does nothing when supabase client is unavailable", async () => {
    createSupabaseServerClientMock.mockResolvedValue(null)

    writeLog({
      action: "create",
      resourceType: "farm",
      userId: "user-1",
    })
    await flushPromises()

    expect(createSupabaseServerClientMock).toHaveBeenCalled()
  })

  it("writes activity log payload with expected fields", async () => {
    const insertMock = vi.fn().mockResolvedValue({})
    const fromMock = vi.fn().mockReturnValue({ insert: insertMock })
    createSupabaseServerClientMock.mockResolvedValue({ from: fromMock })

    writeLog({
      action: "update",
      details: { key: "value" },
      resourceId: "id-1",
      resourceName: "Lote A",
      resourceType: "lot",
      userId: "user-1",
    })
    await flushPromises()

    expect(fromMock).toHaveBeenCalledWith("activity_logs")
    expect(insertMock).toHaveBeenCalledWith({
      action: "update",
      details: { key: "value" },
      resource_id: "id-1",
      resource_name: "Lote A",
      resource_type: "lot",
      user_id: "user-1",
    })
  })

  it("swallows async errors", async () => {
    createSupabaseServerClientMock.mockRejectedValue(new Error("boom"))

    expect(() =>
      writeLog({
        action: "delete",
        resourceType: "farm",
        userId: "user-1",
      })
    ).not.toThrow()

    await flushPromises()
  })
})
