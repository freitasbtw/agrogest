import { beforeEach, describe, expect, it, vi } from "vitest"

import { createSupabaseBrowserClient } from "@/lib/supabase/client"

const { createBrowserClientMock, getSupabaseRuntimeConfigMock } = vi.hoisted(() => ({
  createBrowserClientMock: vi.fn(),
  getSupabaseRuntimeConfigMock: vi.fn(),
}))

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: createBrowserClientMock,
}))

vi.mock("@/lib/supabase/config", () => ({
  getSupabaseRuntimeConfig: getSupabaseRuntimeConfigMock,
}))

describe("createSupabaseBrowserClient", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns null when runtime config is missing", () => {
    getSupabaseRuntimeConfigMock.mockReturnValue(null)

    expect(createSupabaseBrowserClient()).toBeNull()
    expect(createBrowserClientMock).not.toHaveBeenCalled()
  })

  it("creates browser client when runtime config exists", () => {
    const supabaseClient = { auth: {} }
    getSupabaseRuntimeConfigMock.mockReturnValue({
      anonKey: "anon",
      url: "https://example.supabase.co",
    })
    createBrowserClientMock.mockReturnValue(supabaseClient)

    expect(createSupabaseBrowserClient()).toBe(supabaseClient)
    expect(createBrowserClientMock).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "anon"
    )
  })
})
