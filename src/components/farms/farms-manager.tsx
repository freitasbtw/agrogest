"use client"

import { useMemo, useState } from "react"
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { ConfirmAction } from "@/components/confirm-action"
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
  cultureTypeLabels,
  cultureTypes,
  farmResponseSchema,
} from "@/lib/schemas/agro"
import type { CultureType, Farm } from "@/lib/supabase/database.types"

type SortField = "name" | "area_hectares" | "culture_type"
type SortDir = "asc" | "desc"

type FarmsManagerProps = {
  initialFarms: Farm[]
}

type FarmDraft = {
  area_hectares: string
  culture_type: CultureType
  location: string
  name: string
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

export function FarmsManager({ initialFarms }: FarmsManagerProps) {
  const [farms, setFarms] = useState(initialFarms)
  const [draft, setDraft] = useState<FarmDraft>(emptyDraft)
  const [editingFarm, setEditingFarm] = useState<Farm | null>(null)
  const [editDraft, setEditDraft] = useState<FarmDraft>(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [search, setSearch] = useState("")
  const [sortField, setSortField] = useState<SortField>("name")
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  const totalArea = useMemo(
    () => farms.reduce((total, farm) => total + farm.area_hectares, 0),
    [farms]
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

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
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

      <Card className="min-w-0">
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
                filteredFarms.map((farm) => (
                  <TableRow key={farm.id}>
                    <TableCell className="font-medium">{farm.name}</TableCell>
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
                      <div className="flex items-center justify-end gap-1">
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
                      </div>
                    </TableCell>
                  </TableRow>
                ))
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
    </div>
  )
}
