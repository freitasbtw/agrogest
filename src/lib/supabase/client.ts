"use client"

import { createBrowserClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"

import { getSupabaseRuntimeConfig } from "@/lib/supabase/config"
import type { Database } from "@/lib/supabase/database.types"

export function createSupabaseBrowserClient(): SupabaseClient<Database> | null {
  const config = getSupabaseRuntimeConfig()

  if (config === null) {
    return null
  }

  return createBrowserClient<Database>(config.url, config.anonKey)
}

