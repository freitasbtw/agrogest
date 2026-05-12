import { beforeEach, describe, expect, it, vi } from "vitest"

import { createSupabaseServerClient } from "@/lib/supabase/server"

const { createServerClientMock, cookiesMock, getSupabaseRuntimeConfigMock } = vi.hoisted(
  () => ({
    createServerClientMock: vi.fn(),
    cookiesMock: vi.fn(),
    getSupabaseRuntimeConfigMock: vi.fn(),
  })
)

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}))

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
}))

vi.mock("@/lib/supabase/config", () => ({
  getSupabaseRuntimeConfig: getSupabaseRuntimeConfigMock,
}))

describe("createSupabaseServerClient", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns null when runtime config is missing", async () => {
    getSupabaseRuntimeConfigMock.mockReturnValue(null)

    await expect(createSupabaseServerClient()).resolves.toBeNull()
    expect(cookiesMock).not.toHaveBeenCalled()
    expect(createServerClientMock).not.toHaveBeenCalled()
  })

  it("creates server client and wires cookie handlers", async () => {
    const cookieStore = {
      getAll: vi.fn(() => [{ name: "sb", value: "token" }]),
      set: vi.fn(),
    }
    const supabaseClient = { auth: {} }

    getSupabaseRuntimeConfigMock.mockReturnValue({
      anonKey: "anon",
      url: "https://example.supabase.co",
    })
    cookiesMock.mockResolvedValue(cookieStore)
    createServerClientMock.mockReturnValue(supabaseClient)

    await expect(createSupabaseServerClient()).resolves.toBe(supabaseClient)
    expect(createServerClientMock).toHaveBeenCalledTimes(1)

    const options = createServerClientMock.mock.calls[0][2]
    expect(options.cookies.getAll()).toEqual([{ name: "sb", value: "token" }])
    options.cookies.setAll([{ name: "sb", options: { path: "/" }, value: "next-token" }])
    expect(cookieStore.set).toHaveBeenCalledWith("sb", "next-token", { path: "/" })
  })

  it("swallows cookie write errors in setAll", async () => {
    const cookieStore = {
      getAll: vi.fn(() => []),
      set: vi.fn(() => {
        throw new Error("cannot set cookie")
      }),
    }

    getSupabaseRuntimeConfigMock.mockReturnValue({
      anonKey: "anon",
      url: "https://example.supabase.co",
    })
    cookiesMock.mockResolvedValue(cookieStore)
    createServerClientMock.mockReturnValue({})

    await createSupabaseServerClient()

    const options = createServerClientMock.mock.calls[0][2]
    expect(() =>
      options.cookies.setAll([{ name: "sb", options: { path: "/" }, value: "token" }])
    ).not.toThrow()
  })
})
