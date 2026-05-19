"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  ClipboardListIcon,
  DatabaseIcon,
  LoaderCircleIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UserIcon,
} from "lucide-react"
import { toast } from "sonner"

import { BreedsManager } from "@/components/settings/breeds-manager"
import { ProfileForm } from "@/components/settings/profile-form"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import type { ActivityLog, AnimalBreed } from "@/lib/supabase/database.types"

type SettingsManagerProps = {
  initialBreeds: AnimalBreed[]
  initialLogs: ActivityLog[]
  userEmail: string
}

const resourceTypeLabels: Record<string, string> = {
  animal: "Animal",
  animal_loss: "Baixa",
  breed: "Raca",
  expense: "Despesa",
  farm: "Fazenda",
  farm_invitation: "Convite",
  farm_member: "Membro",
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

function AuditTab({ logs }: { logs: ActivityLog[] }) {
  const [search, setSearch] = useState("")

  const filtered = logs.filter((log) => {
    const term = search.trim().toLowerCase()
    if (!term) return true
    return (
      (log.resource_name ?? "").toLowerCase().includes(term) ||
      (resourceTypeLabels[log.resource_type] ?? log.resource_type)
        .toLowerCase()
        .includes(term) ||
      (actionLabels[log.action] ?? log.action).toLowerCase().includes(term)
    )
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Logs de auditoria</CardTitle>
        <CardDescription>
          Registro de todas as ações realizadas na sua conta.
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

function DangerZoneTab() {
  const router = useRouter()
  const [confirmed, setConfirmed] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<null | string>(null)

  async function handleClear() {
    if (!confirmed) return
    setError(null)
    setIsPending(true)

    try {
      const response = await fetch("/api/user-data", { method: "DELETE" })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const message =
          (body as { error?: string }).error ?? "Não foi possível limpar os dados."
        setError(message)
        toast.error(message)
        return
      }

      toast.success("Todos os dados foram removidos com sucesso.")
      router.push("/dashboard")
      router.refresh()
    } catch {
      const message = "Erro ao conectar com o servidor."
      setError(message)
      toast.error(message)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Zona de perigo</CardTitle>
          <CardDescription>
            Ações irreversíveis que afetam permanentemente os dados da sua conta.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <p className="text-sm font-medium text-destructive">
              Limpar todos os dados
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Remove permanentemente todas as fazendas, animais, lotes,
              despesas, vendas, baixas e logs de auditoria da sua conta. Esta
              ação não pode ser desfeita.
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>Erro ao limpar dados</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex items-start gap-3">
            <Checkbox
              checked={confirmed}
              id="confirm-clear"
              onCheckedChange={(v) => setConfirmed(v === true)}
            />
            <label
              className="cursor-pointer text-sm text-muted-foreground leading-snug"
              htmlFor="confirm-clear"
            >
              Entendo que esta acao e irreversivel e que todos os meus dados
              serao excluidos permanentemente.
            </label>
          </div>

          <div className="flex justify-end">
            <Button
              disabled={!confirmed || isPending}
              onClick={handleClear}
              type="button"
              variant="destructive"
            >
              {isPending ? (
                <LoaderCircleIcon
                  aria-hidden="true"
                  className="animate-spin"
                  data-icon="inline-start"
                />
              ) : (
                <Trash2Icon aria-hidden="true" data-icon="inline-start" />
              )}
              Limpar todos os dados
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function SettingsManager({
  initialBreeds,
  initialLogs,
  userEmail,
}: SettingsManagerProps) {
  return (
    <Tabs defaultValue="breeds">
      <TabsList className="mb-2 w-full justify-start sm:w-fit">
        <TabsTrigger value="breeds">
          <SlidersHorizontalIcon data-icon="inline-start" />
          Racas
        </TabsTrigger>
        <TabsTrigger value="audit">
          <ClipboardListIcon data-icon="inline-start" />
          Auditoria
        </TabsTrigger>
        <TabsTrigger value="profile">
          <UserIcon data-icon="inline-start" />
          Perfil
        </TabsTrigger>
        <TabsTrigger value="data">
          <DatabaseIcon data-icon="inline-start" />
          Dados
        </TabsTrigger>
      </TabsList>

      <TabsContent value="breeds">
        <BreedsManager initialBreeds={initialBreeds} />
      </TabsContent>

      <TabsContent value="audit">
        <AuditTab logs={initialLogs} />
      </TabsContent>

      <TabsContent value="profile">
        <ProfileForm userEmail={userEmail} />
      </TabsContent>

      <TabsContent value="data">
        <DangerZoneTab />
      </TabsContent>
    </Tabs>
  )
}
