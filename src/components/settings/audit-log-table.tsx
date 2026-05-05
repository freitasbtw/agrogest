"use client"

import { useMemo, useState } from "react"
import { SearchIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ActivityLog } from "@/lib/supabase/database.types"

const resourceTypeLabels: Record<string, string> = {
  animal: "Animal",
  animal_loss: "Baixa",
  breed: "Raca",
  expense: "Despesa",
  farm: "Fazenda",
  lot: "Lote",
  lot_loss: "Baixa (lote)",
  sale: "Venda",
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

export function AuditLogTable({ logs }: { logs: ActivityLog[] }) {
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return logs
    return logs.filter(
      (log) =>
        (log.resource_name ?? "").toLowerCase().includes(term) ||
        (resourceTypeLabels[log.resource_type] ?? log.resource_type)
          .toLowerCase()
          .includes(term) ||
        (actionLabels[log.action] ?? log.action).toLowerCase().includes(term)
    )
  }, [logs, search])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Logs de auditoria</CardTitle>
        <CardDescription>
          Registro de todas as acoes realizadas na sua conta.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="relative max-w-xs">
          <SearchIcon
            aria-hidden="true"
            className="absolute left-2.5 top-2.5 size-4 text-muted-foreground"
          />
          <Input
            className="pl-8"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por recurso, tipo, acao..."
            type="search"
            value={search}
          />
        </div>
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
              {filtered.length ? (
                filtered.map((log) => (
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
                      {resourceTypeLabels[log.resource_type] ?? log.resource_type}
                    </TableCell>
                    <TableCell className="font-medium">
                      {log.resource_name ?? "—"}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    className="h-24 text-center text-muted-foreground"
                    colSpan={4}
                  >
                    {search
                      ? `Nenhum log encontrado para "${search}".`
                      : "Nenhuma acao registrada ainda."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
