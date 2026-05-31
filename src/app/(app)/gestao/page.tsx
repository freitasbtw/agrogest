import { PanelsTopLeftIcon } from "lucide-react"

import { ManagementWorkspace } from "@/components/management/management-workspace"
import { PageHeader } from "@/components/page-header"
import { SetupNotice } from "@/components/setup-notice"
import { getManagementData } from "@/lib/data/management"
import {
  getSingleSearchParam,
  type SearchParamsRecord,
} from "@/lib/data/farm-view"
import { requireAnyFarmPageAccess } from "@/lib/data/farm-access"
import type { FarmPermissionScope } from "@/lib/domain/farm-permissions"

type ManagementPageProps = {
  searchParams: Promise<SearchParamsRecord>
}

const managementScopes = [
  "animals",
  "losses",
  "expenses",
  "sales",
] satisfies FarmPermissionScope[]

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

export default async function ManagementPage({
  searchParams,
}: ManagementPageProps) {
  const params = await searchParams
  const farmId = getSingleSearchParam(params, "farmId")
  const requestedArea = getSingleSearchParam(params, "area")
  const accessProfile = await requireAnyFarmPageAccess(managementScopes)
  const managementResult = await getManagementData({ farmId })
  const { metrics } = managementResult.data

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="Controle rebanho, baixas, despesas e vendas em uma operacao unica por lote ou animal."
        icon={PanelsTopLeftIcon}
        stats={[
          { label: "cabecas ativas", value: metrics.activeHeads },
          { label: "lotes ativos", value: metrics.activeLots },
          { label: "baixas", value: metrics.lossesCount },
          { label: "despesas", value: formatCurrency(metrics.expensesTotal) },
          { label: "resultado", value: formatCurrency(metrics.realizedResult) },
        ]}
        title="Gestao do Rebanho"
      />
      {managementResult.error && <SetupNotice message={managementResult.error} />}
      <ManagementWorkspace
        access={{
          readableScopes: accessProfile.readableScopes,
          writableScopes: accessProfile.writableScopes,
        }}
        data={managementResult.data}
        initialArea={requestedArea}
      />
    </div>
  )
}
