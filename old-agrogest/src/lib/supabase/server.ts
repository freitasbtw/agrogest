import { createServerClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

import { getSupabaseRuntimeConfig } from "@/lib/supabase/config"
import type { Database } from "@/lib/supabase/database.types"

export async function createSupabaseServerClient(): Promise<SupabaseClient<Database> | null> {
  const config = getSupabaseRuntimeConfig()

  if (config === null) {
    return null
  }

  const cookieStore = await cookies()

  return createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Server Components cannot write cookies. Route Handlers and Proxy can.
        }
      },
    },
  })
}

