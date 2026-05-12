import { afterEach, describe, expect, it } from "vitest"

import { getSupabaseRuntimeConfig } from "@/lib/supabase/config"

const originalEnv = {
  anon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  publishable: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
}

afterEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = originalEnv.url
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalEnv.publishable
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalEnv.anon
})

describe("supabase config", () => {
  it("returns null when required env vars are missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    expect(getSupabaseRuntimeConfig()).toBeNull()
  })

  it("uses publishable key when available", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co"
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-key"
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key"

    expect(getSupabaseRuntimeConfig()).toEqual({
      anonKey: "publishable-key",
      url: "https://example.supabase.co",
    })
  })

  it("falls back to anon key when publishable key is not set", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co"
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key"

    expect(getSupabaseRuntimeConfig()).toEqual({
      anonKey: "anon-key",
      url: "https://example.supabase.co",
    })
  })
})
