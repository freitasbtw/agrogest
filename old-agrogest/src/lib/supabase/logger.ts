import type { AuditResourceType } from "@/lib/audit/resource-types"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { logSecondaryFailure } from "@/lib/api/logging"

type LogAction = "create" | "update" | "delete"

type WriteLogOptions = {
  action: LogAction
  actorUserId?: string | null
  details?: Record<string, unknown>
  farmId?: string | null
  resourceId?: string | null
  resourceName?: string | null
  resourceType: AuditResourceType
  userId: string
}

export function writeLog(options: WriteLogOptions): void {
  createSupabaseServerClient()
    .then(async (supabase) => {
      if (!supabase) {
        logSecondaryFailure({
          event: "activity_log_skipped",
          message: "Activity log skipped because Supabase is not configured.",
          resourceId: options.resourceId,
          resourceType: options.resourceType,
          userId: options.userId,
        })
        return
      }

      const { error } = await supabase.from("activity_logs").insert({
        action: options.action,
        actor_user_id: options.actorUserId ?? options.userId,
        details: (options.details as unknown as import("@/lib/supabase/database.types").Json) ?? null,
        farm_id: options.farmId ?? null,
        resource_id: options.resourceId ?? null,
        resource_name: options.resourceName ?? null,
        resource_type: options.resourceType,
        user_id: options.userId,
      })

      if (error) {
        logSecondaryFailure({
          error,
          event: "activity_log_insert_failed",
          message: "Activity log insert failed without blocking the main flow.",
          resourceId: options.resourceId,
          resourceType: options.resourceType,
          userId: options.userId,
        })
      }
    })
    .catch((error: unknown) => {
      logSecondaryFailure({
        error,
        event: "activity_log_unhandled_failure",
        message: "Activity log failed before the insert request completed.",
        resourceId: options.resourceId,
        resourceType: options.resourceType,
        userId: options.userId,
      })
    })
}
