import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

import { getSupabaseRuntimeConfig } from "@/lib/supabase/config"
import type { Database } from "@/lib/supabase/database.types"

const protectedRoutePrefixes = [
  "/inicio",
  "/fazendas",
  "/animais",
  "/perdas",
  "/despesas",
  "/vendas",
  "/configuracoes",
]
const authRoutePrefixes = ["/entrar", "/cadastro"]
const apiMutationMethods = new Set(["DELETE", "PATCH", "POST", "PUT"])
const apiJsonBodyMethods = new Set(["PATCH", "POST", "PUT"])
const rateLimitWindowMs = 60_000
const rateLimitMaxRequests = 90
const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

function startsWithAny(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

function clientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for")

  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "unknown"
  }

  return request.headers.get("x-real-ip") ?? "unknown"
}

function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin")

  if (!origin) {
    return true
  }

  try {
    return new URL(origin).host === request.headers.get("host")
  } catch {
    return false
  }
}

function hasJsonBody(request: NextRequest): boolean {
  const contentType = request.headers.get("content-type")

  return Boolean(contentType?.toLowerCase().includes("application/json"))
}

function isWithinRateLimit(request: NextRequest): boolean {
  const now = Date.now()
  const key = [
    clientIp(request),
    request.method,
    request.nextUrl.pathname,
  ].join(":")
  const current = rateLimitStore.get(key)

  if (!current || current.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + rateLimitWindowMs })
    return true
  }

  if (current.count >= rateLimitMaxRequests) {
    return false
  }

  current.count += 1

  if (rateLimitStore.size > 1_000) {
    for (const [storedKey, entry] of rateLimitStore) {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(storedKey)
      }
    }
  }

  return true
}

function apiMutationGuard(request: NextRequest): NextResponse | null {
  const pathname = request.nextUrl.pathname

  if (!pathname.startsWith("/api/") || !apiMutationMethods.has(request.method)) {
    return null
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Origem da requisicao nao autorizada." },
      { status: 403 }
    )
  }

  if (apiJsonBodyMethods.has(request.method) && !hasJsonBody(request)) {
    return NextResponse.json(
      { error: "Envie o corpo da requisicao em JSON." },
      { status: 415 }
    )
  }

  if (!isWithinRateLimit(request)) {
    return NextResponse.json(
      { error: "Muitas requisicoes. Aguarde alguns instantes e tente novamente." },
      { status: 429 }
    )
  }

  return null
}

function redirectWithCookies(
  request: NextRequest,
  response: NextResponse,
  pathname: string
): NextResponse {
  const redirectUrl = request.nextUrl.clone()
  redirectUrl.pathname = pathname
  redirectUrl.search = pathname === "/entrar" ? `next=${request.nextUrl.pathname}` : ""

  const redirectResponse = NextResponse.redirect(redirectUrl)
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie)
  })

  return redirectResponse
}

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const apiGuardResponse = apiMutationGuard(request)

  if (apiGuardResponse !== null) {
    return apiGuardResponse
  }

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
    return redirectWithCookies(request, response, "/entrar")
  }

  if (isAuthenticated && startsWithAny(pathname, authRoutePrefixes)) {
    return redirectWithCookies(request, response, "/inicio")
  }

  return response
}
