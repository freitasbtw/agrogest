"use client"

import { useMemo, useState } from "react"
import {
  ChevronDownIcon,
  ChevronUpIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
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
  const [editingId, setEditingId] = useState<string | null>(null)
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

  function resetForm() {
    setDraft(emptyDraft)
    setEditingId(null)
    setError(null)
  }

  function startEdit(farm: Farm) {
    setDraft(farmToDraft(farm))
    setEditingId(farm.id)
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsPending(true)
    const isEditing = editingId !== null

    const payload = {
      area_hectares: Number(draft.area_hectares),
      culture_type: draft.culture_type,
      location: draft.location,
      name: draft.name,
    }

    const response = await fetch(
      editingId ? `/api/farms/${editingId}` : "/api/farms",
      {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: editingId ? "PATCH" : "POST",
      }
    )

    const body = await readResponseJson(response)

    if (!response.ok) {
      const message = apiErrorMessage(body, "Nao foi possivel salvar a fazenda.")
      setError(message)
      toast.error(message)
      setIsPending(false)
      return
    }

    const parsed = farmResponseSchema.safeParse(body)

    if (!parsed.success) {
      setError("A API retornou uma fazenda em formato inesperado.")
      toast.error("A API retornou uma fazenda em formato inesperado.")
      setIsPending(false)
      return
    }

    setFarms((current) =>
      editingId
        ? current.map((farm) =>
            farm.id === parsed.data.farm.id ? parsed.data.farm : farm
          )
        : [parsed.data.farm, ...current]
    )
    resetForm()
    toast.success(
      isEditing
        ? "Fazenda atualizada com sucesso."
        : "Fazenda cadastrada com sucesso."
    )
    setIsPending(false)
  }

  async function deleteFarm(farm: Farm) {
    setError(null)

    try {
      const response = await fetch(`/api/farms/${farm.id}`, { method: "DELETE" })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel remover a fazenda.")
        setError(message)
        toast.error(message)
        return
      }

      setFarms((current) => current.filter((item) => item.id !== farm.id))
      if (editingId === farm.id) {
        resetForm()
      }
      toast.success("Fazenda removida com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de fazendas.")
      toast.error("Nao foi possivel conectar a API de fazendas.")
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? "Editar fazenda" : "Nova fazenda"}</CardTitle>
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
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button disabled={isPending} type="submit">
                {isPending ? (
                  <LoaderCircleIcon data-icon="inline-start" />
                ) : (
                  <PlusIcon data-icon="inline-start" />
                )}
                {editingId ? "Salvar" : "Cadastrar"}
              </Button>
              {editingId && (
                <Button disabled={isPending} onClick={resetForm} type="button" variant="outline">
                  <XIcon data-icon="inline-start" />
                  Cancelar
                </Button>
              )}
            </div>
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
                <TableHead className="text-right">Acoes</TableHead>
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
                      <div className="flex flex-col justify-end gap-2 sm:flex-row">
                        <Button onClick={() => startEdit(farm)} size="sm" variant="outline">
                          <PencilIcon data-icon="inline-start" />
                          Editar
                        </Button>
                        <ConfirmAction
                          confirmLabel="Remover"
                          description={`A fazenda ${farm.name} sera removida do cadastro.`}
                          onConfirm={() => deleteFarm(farm)}
                          title="Remover fazenda?"
                        >
                          <Button size="sm" variant="destructive">
                            <Trash2Icon data-icon="inline-start" />
                            Remover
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
    </div>
  )
}
