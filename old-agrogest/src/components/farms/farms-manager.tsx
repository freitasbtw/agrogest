"use client"

import { useMemo, useState } from "react"
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  EyeIcon,
  LoaderCircleIcon,
  MailPlusIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Share2Icon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ConfirmAction } from "@/components/confirm-action"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  editorPermissionScopes,
  editorWritablePermissionScopes,
  farmPermissionDescriptions,
  farmPermissionLabels,
  farmPermissionScopes,
  isWritableFarmPermissionScope,
  normalizePermissionScopes,
  normalizeWritablePermissionScopes,
  type FarmPermissionScope,
} from "@/lib/domain/farm-permissions"
import {
  cultureTypeLabels,
  cultureTypes,
  farmResponseSchema,
} from "@/lib/schemas/agro"
import type {
  CultureType,
  Farm,
  FarmInvitation,
  FarmMember,
} from "@/lib/supabase/database.types"
import { cn } from "@/lib/utils"

type SortField = "name" | "area_hectares" | "culture_type"
type SortDir = "asc" | "desc"

type FarmsManagerProps = {
  canCreateFarms?: boolean
  canManageFarms?: boolean
  currentUserId: string | null
  initialFarms: Farm[]
}

type FarmDraft = {
  area_hectares: string
  culture_type: CultureType
  location: string
  name: string
}

type CollaborationData = {
  invitations: FarmInvitation[]
  members: FarmMember[]
}

const emptyDraft: FarmDraft = {
  area_hectares: "",
  culture_type: "soja",
  location: "",
  name: "",
}

const cultureItems = cultureTypes.map((type) => ({
  label: cultureTypeLabels[type],
  value: type,
}))

const viewerScopes = editorPermissionScopes()
const writerScopes = editorWritablePermissionScopes()

type InvitePreset = "viewer" | "editor" | "custom"

const invitationStatusLabels: Record<string, string> = {
  accepted: "Aceito",
  expired: "Expirado",
  pending: "Pendente",
  revoked: "Revogado",
}

function detectInvitePreset(
  reads: FarmPermissionScope[],
  writes: FarmPermissionScope[]
): InvitePreset {
  const readSet = new Set(reads)
  const isFullRead =
    viewerScopes.length === readSet.size &&
    viewerScopes.every((scope) => readSet.has(scope))

  if (!isFullRead) return "custom"
  if (writes.length === 0) return "viewer"

  const writeSet = new Set(writes)
  const isFullWrite =
    writerScopes.length === writeSet.size &&
    writerScopes.every((scope) => writeSet.has(scope))

  return isFullWrite ? "editor" : "custom"
}

function farmToDraft(farm: Farm): FarmDraft {
  return {
    area_hectares: String(farm.area_hectares),
    culture_type: farm.culture_type,
    location: farm.location,
    name: farm.name,
  }
}

function formatArea(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)
}

export function FarmsManager({
  canCreateFarms = true,
  canManageFarms = true,
  currentUserId,
  initialFarms,
}: FarmsManagerProps) {
  const [farms, setFarms] = useState(initialFarms)
  const [draft, setDraft] = useState<FarmDraft>(emptyDraft)
  const [editingFarm, setEditingFarm] = useState<Farm | null>(null)
  const [editDraft, setEditDraft] = useState<FarmDraft>(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [collaborationData, setCollaborationData] = useState<CollaborationData>({
    invitations: [],
    members: [],
  })
  const [collaborationFarm, setCollaborationFarm] = useState<Farm | null>(null)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteReadScopes, setInviteReadScopes] =
    useState<FarmPermissionScope[]>(viewerScopes)
  const [inviteWriteScopes, setInviteWriteScopes] =
    useState<FarmPermissionScope[]>([])
  const [isCollaborationLoading, setIsCollaborationLoading] = useState(false)
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [sortField, setSortField] = useState<SortField>("name")
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  const totalArea = useMemo(
    () => farms.reduce((total, farm) => total + farm.area_hectares, 0),
    [farms]
  )

  const activeInvitePreset = useMemo(
    () => detectInvitePreset(inviteReadScopes, inviteWriteScopes),
    [inviteReadScopes, inviteWriteScopes]
  )

  const filteredFarms = useMemo(() => {
    const term = search.trim().toLowerCase()
    const filtered = term
      ? farms.filter(
          (farm) =>
            farm.name.toLowerCase().includes(term) ||
            farm.location.toLowerCase().includes(term) ||
            cultureTypeLabels[farm.culture_type].toLowerCase().includes(term)
        )
      : farms

    return [...filtered].sort((a, b) => {
      const mul = sortDir === "asc" ? 1 : -1
      if (sortField === "area_hectares") {
        return (a.area_hectares - b.area_hectares) * mul
      }
      const aVal = sortField === "culture_type"
        ? cultureTypeLabels[a.culture_type]
        : a.name
      const bVal = sortField === "culture_type"
        ? cultureTypeLabels[b.culture_type]
        : b.name
      return aVal.localeCompare(bVal, "pt-BR") * mul
    })
  }, [farms, search, sortField, sortDir])

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortField(field)
      setSortDir("asc")
    }
  }

  function sortIcon(field: SortField) {
    if (sortField !== field) return null
    return sortDir === "asc"
      ? <ChevronUpIcon aria-hidden="true" className="ml-1 inline size-3" />
      : <ChevronDownIcon aria-hidden="true" className="ml-1 inline size-3" />
  }

  function startEdit(farm: Farm) {
    setEditDraft(farmToDraft(farm))
    setEditingFarm(farm)
    setError(null)
  }

  function cancelEdit() {
    setEditingFarm(null)
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsPending(true)

    const payload = {
      area_hectares: Number(draft.area_hectares),
      culture_type: draft.culture_type,
      location: draft.location,
      name: draft.name,
    }

    try {
      const response = await fetch("/api/farms", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível salvar a fazenda.")
        setError(message)
        toast.error(message)
        return
      }

      const parsed = farmResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou uma fazenda em formato inesperado.")
        toast.error("A API retornou uma fazenda em formato inesperado.")
        return
      }

      setFarms((current) => [parsed.data.farm, ...current])
      setDraft(emptyDraft)
      toast.success("Fazenda cadastrada com sucesso.")
    } catch {
      setError("Não foi possível conectar a API de fazendas.")
      toast.error("Não foi possível conectar a API de fazendas.")
    } finally {
      setIsPending(false)
    }
  }

  async function handleSaveEdit() {
    if (!editingFarm) return
    const farmId = editingFarm.id
    setError(null)
    setIsPending(true)

    const payload = {
      area_hectares: Number(editDraft.area_hectares),
      culture_type: editDraft.culture_type,
      location: editDraft.location,
      name: editDraft.name,
    }

    try {
      const response = await fetch(`/api/farms/${farmId}`, {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível atualizar a fazenda.")
        toast.error(message)
        return
      }

      const parsed = farmResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error("A API retornou uma fazenda em formato inesperado.")
        return
      }

      setFarms((current) =>
        current.map((farm) =>
          farm.id === parsed.data.farm.id ? parsed.data.farm : farm
        )
      )
      cancelEdit()
      toast.success("Fazenda atualizada com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de fazendas.")
    } finally {
      setIsPending(false)
    }
  }

  async function deleteFarm(farm: Farm) {
    try {
      const response = await fetch(`/api/farms/${farm.id}`, { method: "DELETE" })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível remover a fazenda.")
        toast.error(message)
        return
      }

      setFarms((current) => current.filter((item) => item.id !== farm.id))
      if (editingFarm?.id === farm.id) cancelEdit()
      toast.success("Fazenda removida com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de fazendas.")
    }
  }

  async function loadCollaboration(farm: Farm) {
    setCollaborationFarm(farm)
    setLastInviteUrl(null)
    setIsCollaborationLoading(true)

    try {
      const response = await fetch(`/api/farm-invitations?farmId=${farm.id}`)
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel carregar os convidados.")
        toast.error(message)
        return
      }

      const data = body as Partial<CollaborationData>
      setCollaborationData({
        invitations: data.invitations ?? [],
        members: data.members ?? [],
      })
    } catch {
      toast.error("Nao foi possivel conectar a API de convites.")
    } finally {
      setIsCollaborationLoading(false)
    }
  }

  function setInvitePreset(preset: "editor" | "viewer") {
    setInviteReadScopes(viewerScopes)
    setInviteWriteScopes(preset === "editor" ? writerScopes : [])
  }

  function toggleReadScope(scope: FarmPermissionScope, checked: boolean) {
    setInviteReadScopes((current) => {
      const next = checked
        ? normalizePermissionScopes([...current, scope])
        : normalizePermissionScopes(current.filter((item) => item !== scope))

      setInviteWriteScopes((writes) =>
        normalizeWritablePermissionScopes(next, writes)
      )

      return next
    })
  }

  function toggleWriteScope(scope: FarmPermissionScope, checked: boolean) {
    if (!isWritableFarmPermissionScope(scope)) return

    setInviteReadScopes((current) =>
      normalizePermissionScopes([...current, scope])
    )
    setInviteWriteScopes((current) =>
      normalizeWritablePermissionScopes(
        [...inviteReadScopes, scope],
        checked
          ? [...current, scope]
          : current.filter((item) => item !== scope)
      )
    )
  }

  async function createInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!collaborationFarm) return
    setIsCollaborationLoading(true)
    setLastInviteUrl(null)

    try {
      const response = await fetch("/api/farm-invitations", {
        body: JSON.stringify({
          email: inviteEmail,
          farm_id: collaborationFarm.id,
          read_permissions: inviteReadScopes,
          write_permissions: inviteWriteScopes,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel criar o convite.")
        toast.error(message)
        return
      }

      const created = body as { acceptUrl?: string; invitation?: FarmInvitation }
      if (created.invitation) {
        setCollaborationData((current) => ({
          ...current,
          invitations: [created.invitation!, ...current.invitations],
        }))
      }
      if (created.acceptUrl) {
        setLastInviteUrl(created.acceptUrl)
        await navigator.clipboard?.writeText(created.acceptUrl).catch(() => undefined)
      }
      setInviteEmail("")
      toast.success("Convite criado. Link copiado para a area de transferencia.")
    } catch {
      toast.error("Nao foi possivel conectar a API de convites.")
    } finally {
      setIsCollaborationLoading(false)
    }
  }

  async function revokeInvitation(invitation: FarmInvitation) {
    try {
      const response = await fetch(`/api/farm-invitations/${invitation.id}`, {
        method: "DELETE",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        toast.error(apiErrorMessage(body, "Nao foi possivel revogar o convite."))
        return
      }

      setCollaborationData((current) => ({
        ...current,
        invitations: current.invitations.map((item) =>
          item.id === invitation.id
            ? { ...item, revoked_at: new Date().toISOString(), status: "revoked" }
            : item
        ),
      }))
      toast.success("Convite revogado.")
    } catch {
      toast.error("Nao foi possivel conectar a API de convites.")
    }
  }

  async function updateMember(member: FarmMember, preset: "editor" | "viewer") {
    const readPermissions = viewerScopes
    const writePermissions = preset === "editor" ? writerScopes : []

    try {
      const response = await fetch(`/api/farm-members/${member.id}`, {
        body: JSON.stringify({
          read_permissions: readPermissions,
          write_permissions: writePermissions,
        }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        toast.error(apiErrorMessage(body, "Nao foi possivel atualizar o membro."))
        return
      }

      const payload = body as { member?: FarmMember }
      if (payload.member) {
        setCollaborationData((current) => ({
          ...current,
          members: current.members.map((item) =>
            item.id === payload.member!.id ? payload.member! : item
          ),
        }))
      }
      toast.success("Permissoes atualizadas.")
    } catch {
      toast.error("Nao foi possivel conectar a API de membros.")
    }
  }

  async function removeMember(member: FarmMember) {
    try {
      const response = await fetch(`/api/farm-members/${member.id}`, {
        method: "DELETE",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        toast.error(apiErrorMessage(body, "Nao foi possivel remover o membro."))
        return
      }

      setCollaborationData((current) => ({
        ...current,
        members: current.members.filter((item) => item.id !== member.id),
      }))
      toast.success("Membro removido.")
    } catch {
      toast.error("Nao foi possivel conectar a API de membros.")
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
      {canCreateFarms && (
      <Card>
        <CardHeader>
          <CardTitle>Nova fazenda</CardTitle>
          <CardDescription>Cadastre propriedades, area e cultura principal.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            {error && (
              <Alert variant="destructive">
                <AlertTitle>Erro no cadastro</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="farm-name">Nome</FieldLabel>
                <Input
                  id="farm-name"
                  maxLength={120}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, name: event.target.value }))
                  }
                  required
                  value={draft.name}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="farm-location">Localizacao</FieldLabel>
                <Input
                  id="farm-location"
                  maxLength={160}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      location: event.target.value,
                    }))
                  }
                  required
                  value={draft.location}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="farm-area">Area em hectares</FieldLabel>
                <Input
                  id="farm-area"
                  min="0"
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      area_hectares: event.target.value,
                    }))
                  }
                  required
                  step="0.01"
                  type="number"
                  value={draft.area_hectares}
                />
              </Field>
              <Field>
                <FieldLabel>Tipo de cultura</FieldLabel>
                <Select<CultureType>
                  items={cultureItems}
                  onValueChange={(value) => {
                    if (value !== null) {
                      setDraft((current) => ({ ...current, culture_type: value }))
                    }
                  }}
                  value={draft.culture_type}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {cultureItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>
            <Button disabled={isPending} type="submit">
              {isPending ? (
                <LoaderCircleIcon data-icon="inline-start" />
              ) : (
                <PlusIcon data-icon="inline-start" />
              )}
              Cadastrar
            </Button>
          </form>
        </CardContent>
      </Card>
      )}

      <Card className={cn("min-w-0", !canCreateFarms && "xl:col-span-2")}>
        <CardHeader>
          <CardTitle>Fazendas cadastradas</CardTitle>
          <CardDescription>
            {farms.length} propriedades, {formatArea(totalArea)} hectares totais.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="relative max-w-xs">
            <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              className="pl-8"
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, local ou cultura..."
              type="search"
              value={search}
            />
          </div>
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow>
                <TableHead
                  className="cursor-pointer select-none hover:text-foreground"
                  onClick={() => toggleSort("name")}
                >
                  Nome {sortIcon("name")}
                </TableHead>
                <TableHead>Localizacao</TableHead>
                <TableHead
                  className="cursor-pointer select-none hover:text-foreground"
                  onClick={() => toggleSort("culture_type")}
                >
                  Cultura {sortIcon("culture_type")}
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none text-right hover:text-foreground"
                  onClick={() => toggleSort("area_hectares")}
                >
                  Area {sortIcon("area_hectares")}
                </TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredFarms.length ? (
                filteredFarms.map((farm) => {
                  const isOwner = farm.user_id === currentUserId

                  return (
                  <TableRow key={farm.id}>
                    <TableCell className="font-medium">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{farm.name}</span>
                        {!isOwner && (
                          <Badge
                            className="gap-1 text-[10px] font-medium uppercase tracking-wide"
                            variant="outline"
                          >
                            <Share2Icon aria-hidden="true" className="size-3" />
                            Compartilhada
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{farm.location}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {cultureTypeLabels[farm.culture_type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatArea(farm.area_hectares)} ha
                    </TableCell>
                    <TableCell>
                      {isOwner ? (
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            onClick={() => loadCollaboration(farm)}
                            size="icon"
                            title="Convidados"
                            variant="ghost"
                          >
                            <UsersIcon aria-hidden="true" className="size-4" />
                          </Button>
                          {canManageFarms && (
                            <>
                              <Button
                                onClick={() => startEdit(farm)}
                                size="icon"
                                title="Editar"
                                variant="ghost"
                              >
                                <PencilIcon aria-hidden="true" className="size-4" />
                              </Button>
                              <ConfirmAction
                                confirmLabel="Remover"
                                description={`A fazenda "${farm.name}" sera removida do cadastro.`}
                                onConfirm={() => deleteFarm(farm)}
                                title="Remover fazenda?"
                              >
                                <Button
                                  size="icon"
                                  title="Remover"
                                  variant="ghost"
                                >
                                  <Trash2Icon aria-hidden="true" className="size-4 text-destructive" />
                                </Button>
                              </ConfirmAction>
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <span className="text-xs text-muted-foreground">
                            Acesso convidado
                          </span>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell className="h-28 text-center text-muted-foreground" colSpan={5}>
                    {search
                      ? `Nenhuma fazenda encontrada para "${search}".`
                      : "Nenhuma fazenda cadastrada. Use o formulario ao lado para comecar."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit dialog */}
      <Dialog
        onOpenChange={(open) => { if (!open) cancelEdit() }}
        open={editingFarm !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar fazenda</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-farm-name">Nome</FieldLabel>
              <Input
                id="edit-farm-name"
                maxLength={120}
                onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                required
                value={editDraft.name}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="edit-farm-location">Localizacao</FieldLabel>
              <Input
                id="edit-farm-location"
                maxLength={160}
                onChange={(e) => setEditDraft((d) => ({ ...d, location: e.target.value }))}
                required
                value={editDraft.location}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="edit-farm-area">Area em hectares</FieldLabel>
              <Input
                id="edit-farm-area"
                min="0"
                onChange={(e) => setEditDraft((d) => ({ ...d, area_hectares: e.target.value }))}
                required
                step="0.01"
                type="number"
                value={editDraft.area_hectares}
              />
            </Field>
            <Field>
              <FieldLabel>Tipo de cultura</FieldLabel>
              <Select<CultureType>
                items={cultureItems}
                onValueChange={(value) => {
                  if (value !== null) setEditDraft((d) => ({ ...d, culture_type: value }))
                }}
                value={editDraft.culture_type}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {cultureItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose disabled={isPending}>Cancelar</DialogClose>
            <Button disabled={isPending} onClick={handleSaveEdit}>
              {isPending ? (
                <LoaderCircleIcon data-icon="inline-start" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            setCollaborationFarm(null)
            setLastInviteUrl(null)
          }
        }}
        open={collaborationFarm !== null}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Convidados {collaborationFarm ? `· ${collaborationFarm.name}` : ""}
            </DialogTitle>
            <p className="text-sm text-muted-foreground">
              Compartilhe o acesso desta fazenda com outras pessoas escolhendo
              quais telas elas podem ver ou editar.
            </p>
          </DialogHeader>
          <div className="grid gap-5 lg:grid-cols-[minmax(300px,380px)_1fr]">
            <form
              className="flex flex-col gap-4 rounded-lg border bg-muted/30 p-4"
              onSubmit={createInvitation}
            >
              <div>
                <h3 className="text-sm font-semibold">Novo convite</h3>
                <p className="text-xs text-muted-foreground">
                  A pessoa recebe um link e entra com a conta dela.
                </p>
              </div>

              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="invite-email">E-mail</FieldLabel>
                  <Input
                    id="invite-email"
                    onChange={(event) => setInviteEmail(event.target.value)}
                    placeholder="pessoa@fazenda.com"
                    required
                    type="email"
                    value={inviteEmail}
                  />
                </Field>
              </FieldGroup>

              <div className="flex flex-col gap-2">
                <FieldLabel className="text-xs uppercase tracking-wide text-muted-foreground">
                  Perfil de acesso
                </FieldLabel>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    aria-pressed={activeInvitePreset === "viewer"}
                    className="flex h-auto flex-col items-start gap-0.5 px-3 py-2 text-left"
                    onClick={() => setInvitePreset("viewer")}
                    size="sm"
                    type="button"
                    variant={activeInvitePreset === "viewer" ? "default" : "outline"}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <EyeIcon aria-hidden="true" className="size-3.5" />
                      Visualizador
                    </span>
                    <span className="text-[10px] opacity-80">Apenas leitura</span>
                  </Button>
                  <Button
                    aria-pressed={activeInvitePreset === "editor"}
                    className="flex h-auto flex-col items-start gap-0.5 px-3 py-2 text-left"
                    onClick={() => setInvitePreset("editor")}
                    size="sm"
                    type="button"
                    variant={activeInvitePreset === "editor" ? "default" : "outline"}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
                      Editor
                    </span>
                    <span className="text-[10px] opacity-80">Pode mexer</span>
                  </Button>
                  <Button
                    aria-pressed={activeInvitePreset === "custom"}
                    className="flex h-auto flex-col items-start gap-0.5 px-3 py-2 text-left"
                    disabled
                    size="sm"
                    type="button"
                    variant={activeInvitePreset === "custom" ? "default" : "outline"}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <SlidersHorizontalIcon aria-hidden="true" className="size-3.5" />
                      Personalizado
                    </span>
                    <span className="text-[10px] opacity-80">Marque abaixo</span>
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {inviteReadScopes.length} tela(s) liberadas
                  {inviteWriteScopes.length > 0
                    ? ` · ${inviteWriteScopes.length} com edição`
                    : ""}
                </p>
              </div>

              <div className="rounded-lg border bg-background">
                <div className="grid grid-cols-[1fr_3rem_3rem] items-center border-b px-3 py-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  <span>Tela</span>
                  <span className="text-center">Ver</span>
                  <span className="text-center">Editar</span>
                </div>
                <ul className="divide-y">
                  {farmPermissionScopes.map((scope) => {
                    const canEditScope = isWritableFarmPermissionScope(scope)

                    return (
                      <li
                        key={scope}
                        className="grid grid-cols-[1fr_3rem_3rem] items-center px-3 py-1.5 text-sm"
                        title={farmPermissionDescriptions[scope]}
                      >
                        <span className="font-medium">
                          {farmPermissionLabels[scope]}
                        </span>
                        <div className="flex justify-center">
                          <Checkbox
                            aria-label={`Pode ver ${farmPermissionLabels[scope]}`}
                            checked={inviteReadScopes.includes(scope)}
                            onCheckedChange={(checked) =>
                              toggleReadScope(scope, checked === true)
                            }
                          />
                        </div>
                        <div className="flex justify-center">
                          <Checkbox
                            aria-label={`Pode editar ${farmPermissionLabels[scope]}`}
                            checked={inviteWriteScopes.includes(scope)}
                            disabled={!canEditScope}
                            onCheckedChange={(checked) =>
                              toggleWriteScope(scope, checked === true)
                            }
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>

              {lastInviteUrl && (
                <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckIcon aria-hidden="true" className="size-4" />
                    Convite criado e link copiado
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Compartilhe o link abaixo com a pessoa convidada.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Input className="bg-background" readOnly value={lastInviteUrl} />
                    <Button
                      onClick={() => {
                        navigator.clipboard?.writeText(lastInviteUrl)
                        toast.success("Link copiado.")
                      }}
                      size="icon"
                      type="button"
                      variant="outline"
                    >
                      <CopyIcon aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </div>
              )}

              <Button
                disabled={isCollaborationLoading || !inviteReadScopes.length}
                type="submit"
              >
                {isCollaborationLoading ? (
                  <LoaderCircleIcon data-icon="inline-start" />
                ) : (
                  <MailPlusIcon data-icon="inline-start" />
                )}
                Enviar convite
              </Button>
            </form>

            <div className="flex flex-col gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Membros</h3>
                  <span className="text-xs text-muted-foreground">
                    {collaborationData.members.length}{" "}
                    {collaborationData.members.length === 1 ? "pessoa" : "pessoas"}
                  </span>
                </div>
                <div className="mt-2 rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>E-mail</TableHead>
                        <TableHead className="w-28">Perfil</TableHead>
                        <TableHead className="w-48" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {collaborationData.members.length ? (
                        collaborationData.members.map((member) => {
                        const writeCount = normalizeWritablePermissionScopes(
                          member.read_permissions,
                          member.write_permissions
                        ).length
                        const isOwnerMember = member.role === "owner"
                        const memberIsEditor = !isOwnerMember && writeCount > 0
                        const memberIsViewer = !isOwnerMember && writeCount === 0

                        return (
                          <TableRow key={member.id}>
                            <TableCell className="text-sm">
                              <div className="flex flex-col">
                                <span className="font-medium">
                                  {member.display_name?.trim() ||
                                    member.email ||
                                    member.user_id}
                                </span>
                                {member.display_name && member.email && (
                                  <span className="text-xs text-muted-foreground">
                                    {member.email}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={isOwnerMember ? "default" : "secondary"}>
                                {isOwnerMember
                                  ? "Dono"
                                  : memberIsEditor
                                    ? "Editor"
                                    : "Visualizador"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {!isOwnerMember && (
                                <div className="flex justify-end gap-1">
                                  <Button
                                    aria-pressed={memberIsViewer}
                                    onClick={() => updateMember(member, "viewer")}
                                    size="sm"
                                    type="button"
                                    variant={memberIsViewer ? "default" : "outline"}
                                  >
                                    Ver
                                  </Button>
                                  <Button
                                    aria-pressed={memberIsEditor}
                                    onClick={() => updateMember(member, "editor")}
                                    size="sm"
                                    type="button"
                                    variant={memberIsEditor ? "default" : "outline"}
                                  >
                                    Editar
                                  </Button>
                                  <ConfirmAction
                                    confirmLabel="Remover"
                                    description={`Remover ${member.display_name?.trim() || member.email || "este membro"} da fazenda?`}
                                    onConfirm={() => removeMember(member)}
                                    title="Remover membro?"
                                  >
                                    <Button size="icon" type="button" variant="ghost">
                                      <Trash2Icon
                                        aria-hidden="true"
                                        className="size-4 text-destructive"
                                      />
                                    </Button>
                                  </ConfirmAction>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                        })
                      ) : (
                        <TableRow>
                          <TableCell
                            className="h-20 text-center text-sm text-muted-foreground"
                            colSpan={3}
                          >
                            {isCollaborationLoading
                              ? "Carregando..."
                              : "Apenas você tem acesso a esta fazenda."}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Convites pendentes</h3>
                  <span className="text-xs text-muted-foreground">
                    {
                      collaborationData.invitations.filter(
                        (item) => item.status === "pending"
                      ).length
                    }{" "}
                    aguardando
                  </span>
                </div>
                <div className="mt-2 rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>E-mail</TableHead>
                        <TableHead className="w-28">Status</TableHead>
                        <TableHead className="w-20" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {collaborationData.invitations.length ? (
                        collaborationData.invitations.map((invitation) => (
                          <TableRow key={invitation.id}>
                            <TableCell className="text-sm">
                              {invitation.invited_email}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  invitation.status === "pending"
                                    ? "secondary"
                                    : invitation.status === "accepted"
                                      ? "default"
                                      : "outline"
                                }
                              >
                                {invitationStatusLabels[invitation.status] ??
                                  invitation.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {invitation.status === "pending" && (
                                <ConfirmAction
                                  confirmLabel="Revogar"
                                  description={`Revogar convite enviado para ${invitation.invited_email}?`}
                                  onConfirm={() => revokeInvitation(invitation)}
                                  title="Revogar convite?"
                                >
                                  <Button size="icon" type="button" variant="ghost">
                                    <Trash2Icon
                                      aria-hidden="true"
                                      className="size-4 text-destructive"
                                    />
                                  </Button>
                                </ConfirmAction>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            className="h-20 text-center text-sm text-muted-foreground"
                            colSpan={3}
                          >
                            Nenhum convite enviado ainda.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <DialogClose>Fechar</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
