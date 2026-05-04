import { createSupabaseServerClient } from "@/lib/supabase/server"

type LogAction = "create" | "update" | "delete"

type WriteLogOptions = {
  action: LogAction
  details?: Record<string, unknown>
  resourceId?: string
  resourceName?: string
  resourceType: string
  userId: string
}

export function writeLog(options: WriteLogOptions): void {
  createSupabaseServerClient()
    .then((supabase) => {
      if (!supabase) return
      return supabase.from("activity_logs").insert({
        action: options.action,
        details: (options.details as unknown as import("@/lib/supabase/database.types").Json) ?? null,
        resource_id: options.resourceId ?? null,
        resource_name: options.resourceName ?? null,
        resource_type: options.resourceType,
        user_id: options.userId,
      })
    })
    .catch(() => undefined)
}
