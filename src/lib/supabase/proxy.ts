import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

import { getSupabaseRuntimeConfig } from "@/lib/supabase/config"
import type { Database } from "@/lib/supabase/database.types"

const protectedRoutePrefixes = [
  "/dashboard",
  "/farms",
  "/animals",
  "/losses",
  "/expenses",
  "/settings",
]
const authRoutePrefixes = ["/login", "/register"]

function startsWithAny(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

function redirectWithCookies(
  request: NextRequest,
  response: NextResponse,
  pathname: string
): NextResponse {
  const redirectUrl = request.nextUrl.clone()
  redirectUrl.pathname = pathname
  redirectUrl.search = pathname === "/login" ? `next=${request.nextUrl.pathname}` : ""

  const redirectResponse = NextResponse.redirect(redirectUrl)
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie)
  })

  return redirectResponse
}

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request })
  const config = getSupabaseRuntimeConfig()

  if (config === null) {
    return response
  }

  const supabase = createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value)
        })

        response = NextResponse.next({ request })

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  const { data } = await supabase.auth.getClaims()
  const isAuthenticated = Boolean(data?.claims.sub)
  const pathname = request.nextUrl.pathname

  if (!isAuthenticated && startsWithAny(pathname, protectedRoutePrefixes)) {
    return redirectWithCookies(request, response, "/login")
  }

  if (isAuthenticated && startsWithAny(pathname, authRoutePrefixes)) {
    return redirectWithCookies(request, response, "/dashboard")
  }

  return response
}
