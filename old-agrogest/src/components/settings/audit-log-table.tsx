"use client"

import Link from "next/link"
import { SearchIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  auditResourceTypeLabel,
  auditResourceTypeOptions,
  type AuditResourceType,
} from "@/lib/audit/resource-types"
import type { PaginationMeta } from "@/lib/api/pagination"
import type { ActivityLog } from "@/lib/supabase/database.types"

type AuditFilters = {
  action?: string
  page?: number
  pageSize?: number
  resourceType?: AuditResourceType
  search?: string
}

type AuditLogTableProps = {
  filters: AuditFilters
  logs: ActivityLog[]
  pagination: PaginationMeta
}

const actionLabels: Record<string, string> = {
  create: "Criacao",
  delete: "Exclusao",
  update: "Edicao",
}

type ActionVariant = "default" | "destructive" | "secondary"

function actionVariant(action: string): ActionVariant {
  if (action === "delete") return "destructive"
  if (action === "create") return "default"
  return "secondary"
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }).format(new Date(value))
}

function pageHref(filters: AuditFilters, page: number): string {
  const params = new URLSearchParams()

  if (filters.search) params.set("q", filters.search)
  if (filters.action) params.set("action", filters.action)
  if (filters.resourceType) params.set("resourceType", filters.resourceType)
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize))
  params.set("page", String(page))

  return `/auditoria?${params.toString()}`
}

export function AuditLogTable({
  filters,
  logs,
  pagination,
}: AuditLogTableProps) {
  const firstItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1
  const lastItem = Math.min(
    pagination.total,
    pagination.page * pagination.pageSize
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Logs de auditoria</CardTitle>
        <CardDescription>
          Registro de acoes com busca, filtros e paginacao no servidor.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          action="/auditoria"
          className="grid gap-2 md:grid-cols-[minmax(180px,1fr)_160px_180px_120px_auto_auto]"
        >
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="absolute left-2.5 top-2.5 size-4 text-muted-foreground"
            />
            <Input
              className="pl-8"
              defaultValue={filters.search ?? ""}
              name="q"
              placeholder="Buscar recurso, tipo ou acao"
              type="search"
            />
          </div>
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={filters.action ?? ""}
            name="action"
          >
            <option value="">Todas acoes</option>
            <option value="create">Criacao</option>
            <option value="update">Edicao</option>
            <option value="delete">Exclusao</option>
          </select>
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={filters.resourceType ?? ""}
            name="resourceType"
          >
            <option value="">Todos tipos</option>
            {auditResourceTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue={String(filters.pageSize ?? pagination.pageSize)}
            name="pageSize"
          >
            <option value="10">10 / pag.</option>
            <option value="25">25 / pag.</option>
            <option value="50">50 / pag.</option>
            <option value="100">100 / pag.</option>
          </select>
          <input name="page" type="hidden" value="1" />
          <Button type="submit">Filtrar</Button>
          <Button nativeButton={false} render={<Link href="/auditoria" />} variant="outline">
            Limpar
          </Button>
        </form>

        <div className="overflow-x-auto">
          <Table className="min-w-[600px]">
            <TableHeader>
              <TableRow>
                <TableHead>Data/hora</TableHead>
                <TableHead>Acao</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Recurso</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length ? (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(log.created_at)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={actionVariant(log.action)}>
                        {actionLabels[log.action] ?? log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {auditResourceTypeLabel(log.resource_type)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {log.resource_name ?? "-"}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    className="h-24 text-center text-muted-foreground"
                    colSpan={4}
                  >
                    Nenhum log encontrado para os filtros atuais.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-col gap-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <span>
            Exibindo {firstItem}-{lastItem} de {pagination.total}
          </span>
          <Pagination className="md:w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  aria-disabled={pagination.page <= 1}
                  className={
                    pagination.page <= 1 ? "pointer-events-none opacity-50" : ""
                  }
                  href={pageHref(filters, Math.max(1, pagination.page - 1))}
                  text="Anterior"
                />
              </PaginationItem>
              <PaginationItem>
                <span className="flex h-9 items-center px-3 text-sm">
                  Pagina {pagination.page} de {pagination.pageCount}
                </span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  aria-disabled={pagination.page >= pagination.pageCount}
                  className={
                    pagination.page >= pagination.pageCount
                      ? "pointer-events-none opacity-50"
                      : ""
                  }
                  href={pageHref(
                    filters,
                    Math.min(pagination.pageCount, pagination.page + 1)
                  )}
                  text="Proxima"
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </CardContent>
    </Card>
  )
}
