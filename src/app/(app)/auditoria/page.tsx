import { ClipboardListIcon } from "lucide-react"

import { AuditLogTable } from "@/components/settings/audit-log-table"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import type { AuditResourceType } from "@/lib/audit/resource-types"
import { getActivityLogs } from "@/lib/data/agro"
import { requireFarmPageAccess } from "@/lib/data/farm-access"

type AuditPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function getSingleParam(
  params: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const value = params[key]

  return Array.isArray(value) ? value[0] : value
}

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10)

  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export default async function AuditPage({ searchParams }: AuditPageProps) {
  await requireFarmPageAccess("audit")
  const params = await searchParams
  const filters = {
    action: getSingleParam(params, "action"),
    page: positiveInt(getSingleParam(params, "page"), 1),
    pageSize: positiveInt(getSingleParam(params, "pageSize"), 25),
    resourceType: getSingleParam(params, "resourceType") as
      | AuditResourceType
      | undefined,
    search: getSingleParam(params, "q"),
  }
  const logsResult = await getActivityLogs(filters)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Historico completo de acoes realizadas na sua conta."
        icon={ClipboardListIcon}
        stats={[{ value: logsResult.data.pagination.total, label: "registros" }]}
        title="Logs de auditoria"
      />
      {logsResult.error && <SetupNotice message={logsResult.error} />}
      <AuditLogTable
        filters={filters}
        logs={logsResult.data.items}
        pagination={logsResult.data.pagination}
      />
    </div>
  )
}
