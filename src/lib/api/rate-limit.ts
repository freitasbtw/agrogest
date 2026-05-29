import { z } from "zod"

import type { ApiSupabaseClient } from "@/lib/api/auth"

const rateLimitResultSchema = z.object({
  allowed: z.boolean(),
  limit: z.number(),
  remaining: z.number(),
  retry_after: z.number(),
})

export type RateLimitResult = z.infer<typeof rateLimitResultSchema>

export type RateLimitOptions = {
  bucket: string
  maxRequests: number
  windowSeconds: number
}

/**
 * Consumes one request from a per-user fixed window backed by the
 * consume_rate_limit RPC. Fails open: if the limiter errors (e.g. transient
 * DB issue), the request is allowed so the feature stays available.
 */
export async function consumeRateLimit(
  supabase: ApiSupabaseClient,
  { bucket, maxRequests, windowSeconds }: RateLimitOptions
): Promise<RateLimitResult> {
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_bucket: bucket,
    p_max_requests: maxRequests,
    p_window_seconds: windowSeconds,
  })

  if (error) {
    console.error("consume_rate_limit failed", { bucket, error })
    return { allowed: true, limit: maxRequests, remaining: maxRequests, retry_after: 0 }
  }

  const parsed = rateLimitResultSchema.safeParse(data)

  if (!parsed.success) {
    console.error("consume_rate_limit returned an unexpected payload", { bucket })
    return { allowed: true, limit: maxRequests, remaining: maxRequests, retry_after: 0 }
  }

  return parsed.data
}
