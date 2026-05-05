import { ClipboardListIcon } from "lucide-react"

import { AuditLogTable } from "@/components/settings/audit-log-table"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import { getActivityLogs } from "@/lib/data/agro"

export default async function AuditPage() {
  const logsResult = await getActivityLogs()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Historico completo de acoes realizadas na sua conta."
        icon={ClipboardListIcon}
        stats={[{ value: logsResult.data.length, label: "registros" }]}
        title="Logs de auditoria"
      />
      {logsResult.error && <SetupNotice message={logsResult.error} />}
      <AuditLogTable logs={logsResult.data} />
    </div>
  )
}
