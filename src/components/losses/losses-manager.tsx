"use client"

import { useMemo, useState } from "react"
import {
  CheckIcon,
  LoaderCircleIcon,
  PencilIcon,
  SearchIcon,
  SkullIcon,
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
import { Textarea } from "@/components/ui/textarea"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  animalLossMutationResponseSchema,
  animalLossResponseSchema,
  animalLossTypeLabels,
  animalLossTypes,
  animalLotLossMutationResponseSchema,
} from "@/lib/schemas/agro"
import type {
  Animal,
  AnimalLoss,
  AnimalLossType,
  AnimalLot,
  AnimalLotLoss,
} from "@/lib/supabase/database.types"

type LossesManagerProps = {
  initialAnimalLosses: AnimalLoss[]
  initialAnimals: Animal[]
  initialLotLosses: AnimalLotLoss[]
  initialLots: AnimalLot[]
}

type AnimalLossDraft = {
  animal_id: string
  loss_type: AnimalLossType
  occurred_on: string
  reason: string
}

type LossEditDraft = {
  loss_type: AnimalLossType
  occurred_on: string
  quantity: string
  reason: string
}

type SelectItemOption<T extends string> = {
  label: string
  value: T
}

type LossSource = "animal" | "lot"

type HistoryEntry = {
  id: string
  label: string
  loss_type: AnimalLossType
  occurred_on: string
  quantity: number
  reason: string
  source: LossSource
  sublabel: string
}

const noAnimalValue = "selecione-animal"

const emptyDraft: AnimalLossDraft = {
  animal_id: noAnimalValue,
  loss_type: "morte",
  occurred_on: "",
  reason: "",
}

const emptyEditDraft: LossEditDraft = {
  loss_type: "morte",
  occurred_on: "",
  quantity: "1",
  reason: "",
}

const lossTypeItems = animalLossTypes.map((t) => ({
  label: animalLossTypeLabels[t],
  value: t,
}))

function SelectField<T extends string>({
  items,
  label,
  onValueChange,
  value,
}: {
  items: Array<SelectItemOption<T>>
  label: string
  onValueChange: (value: T) => void
  value: T
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select<T>
        items={items}
        onValueChange={(next) => {
          if (next !== null) onValueChange(next)
        }}
        value={value}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Sem data"
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`))
}

function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
}

function lossVariant(t: AnimalLossType): "destructive" | "secondary" {
  return t === "morte" ? "destructive" : "secondary"
}

function displayDia(value: string | null): string {
  return value ?? "DIA pendente"
}

function replaceById<T extends { id: string }>(items: T[], item: T): T[] {
  return items.map((current) => (current.id === item.id ? item : current))
}

function upsertActiveAnimal(items: Animal[], animal: Animal): Animal[] {
  const withoutAnimal = items.filter((current) => current.id !== animal.id)

  if (!animal.is_active) {
    return withoutAnimal
  }

  return [animal, ...withoutAnimal]
}

export function LossesManager({
  initialAnimalLosses,
  initialAnimals,
  initialLotLosses,
  initialLots,
}: LossesManagerProps) {
  const [animals, setAnimals] = useState(initialAnimals)
  const [draft, setDraft] = useState<AnimalLossDraft>(emptyDraft)
  const [editingLoss, setEditingLoss] = useState<HistoryEntry | null>(null)
  const [editDraft, setEditDraft] = useState<LossEditDraft>(emptyEditDraft)
  const [error, setError] = useState<null | string>(null)
  const [animalLosses, setAnimalLosses] = useState(initialAnimalLosses)
  const [isPending, setIsPending] = useState(false)
  const [lots, setLots] = useState(initialLots)
  const [lotLosses, setLotLosses] = useState(initialLotLosses)
  const [search, setSearch] = useState("")

  const lotNameById = useMemo(
    () => new Map(lots.map((l) => [l.id, l.name])),
    [lots]
  )

  const animalItems = useMemo(
    () => [
      { label: "Selecione um animal", value: noAnimalValue },
      ...animals.map((a) => ({
        label: `${displayDia(a.dia)} - ${a.tag}`,
        value: a.id,
      })),
    ],
    [animals]
  )

  const allLosses = useMemo<HistoryEntry[]>(() => {
    const individual: HistoryEntry[] = animalLosses.map((l) => ({
      id: l.id,
      label: displayDia(l.dia),
      loss_type: l.loss_type,
      occurred_on: l.occurred_on,
      quantity: 1,
      reason: l.reason,
      source: "animal",
      sublabel: l.tag,
    }))
    const lot: HistoryEntry[] = lotLosses.map((l) => ({
      id: l.id,
      label: lotNameById.get(l.lot_id) ?? "Lote removido",
      loss_type: l.loss_type,
      occurred_on: l.occurred_on,
      quantity: l.quantity,
      reason: l.reason,
      source: "lot",
      sublabel: `${formatInteger(l.quantity)} cabecas (lote)`,
    }))
    return [...individual, ...lot].sort((a, b) =>
      b.occurred_on.localeCompare(a.occurred_on)
    )
  }, [animalLosses, lotLosses, lotNameById])

  const filteredLosses = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return allLosses
    return allLosses.filter(
      (l) =>
        l.label.toLowerCase().includes(term) ||
        l.sublabel.toLowerCase().includes(term) ||
        l.reason.toLowerCase().includes(term)
    )
  }, [allLosses, search])

  function startEdit(loss: HistoryEntry) {
    setEditDraft({
      loss_type: loss.loss_type,
      occurred_on: loss.occurred_on,
      quantity: String(loss.quantity),
      reason: loss.reason,
    })
    setEditingLoss(loss)
  }

  function cancelEdit() {
    setEditingLoss(null)
    setEditDraft(emptyEditDraft)
  }

  async function handleSaveEdit() {
    if (!editingLoss) return

    const quantity = Number(editDraft.quantity)
    const payload =
      editingLoss.source === "lot"
        ? {
            loss_type: editDraft.loss_type,
            occurred_on: editDraft.occurred_on,
            quantity,
            reason: editDraft.reason,
          }
        : {
            loss_type: editDraft.loss_type,
            occurred_on: editDraft.occurred_on,
            reason: editDraft.reason,
          }
    const endpoint =
      editingLoss.source === "lot"
        ? `/api/animal-lot-losses/${editingLoss.id}`
        : `/api/animal-losses/${editingLoss.id}`

    setIsPending(true)

    try {
      const response = await fetch(endpoint, {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel atualizar a baixa.")
        toast.error(message)
        return
      }

      if (editingLoss.source === "lot") {
        const parsed = animalLotLossMutationResponseSchema.safeParse(body)

        if (!parsed.success) {
          toast.error("A API retornou uma baixa em formato inesperado.")
          return
        }

        setLotLosses((current) => replaceById(current, parsed.data.loss))
        setLots((current) => replaceById(current, parsed.data.lot))
      } else {
        const parsed = animalLossMutationResponseSchema.safeParse(body)

        if (!parsed.success) {
          toast.error("A API retornou uma baixa em formato inesperado.")
          return
        }

        setAnimalLosses((current) => replaceById(current, parsed.data.loss))

        const updatedAnimal = parsed.data.animal

        if (updatedAnimal) {
          setAnimals((current) => upsertActiveAnimal(current, updatedAnimal))
        }
      }

      cancelEdit()
      toast.success("Baixa atualizada com sucesso.")
    } catch {
      toast.error("Nao foi possivel conectar a API de baixas.")
    } finally {
      setIsPending(false)
    }
  }

  async function deleteLoss(loss: HistoryEntry) {
    const endpoint =
      loss.source === "lot"
        ? `/api/animal-lot-losses/${loss.id}`
        : `/api/animal-losses/${loss.id}`

    try {
      const response = await fetch(endpoint, { method: "DELETE" })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel remover a baixa.")
        toast.error(message)
        return
      }

      if (loss.source === "lot") {
        const parsed = animalLotLossMutationResponseSchema.safeParse(body)

        if (!parsed.success) {
          toast.error("A API retornou uma baixa em formato inesperado.")
          return
        }

        setLotLosses((current) =>
          current.filter((item) => item.id !== parsed.data.loss.id)
        )
        setLots((current) => replaceById(current, parsed.data.lot))
      } else {
        const parsed = animalLossMutationResponseSchema.safeParse(body)

        if (!parsed.success) {
          toast.error("A API retornou uma baixa em formato inesperado.")
          return
        }

        setAnimalLosses((current) =>
          current.filter((item) => item.id !== parsed.data.loss.id)
        )

        const updatedAnimal = parsed.data.animal
        const updatedLot = parsed.data.lot

        if (updatedAnimal) {
          setAnimals((current) => upsertActiveAnimal(current, updatedAnimal))
        }

        if (updatedLot) {
          setLots((current) => replaceById(current, updatedLot))
        }
      }

      if (editingLoss?.id === loss.id) cancelEdit()
      toast.success("Baixa removida com sucesso.")
    } catch {
      toast.error("Nao foi possivel conectar a API de baixas.")
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (draft.animal_id === noAnimalValue) {
      setError("Selecione um animal para registrar a baixa.")
      return
    }

    setIsPending(true)

    try {
      const response = await fetch(`/api/animals/${draft.animal_id}/losses`, {
        body: JSON.stringify({
          loss_type: draft.loss_type,
          occurred_on: draft.occurred_on,
          reason: draft.reason,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel registrar a baixa.")
        setError(message)
        toast.error(message)
        return
      }

      const parsed = animalLossResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou uma baixa em formato inesperado.")
        toast.error("A API retornou uma baixa em formato inesperado.")
        return
      }

      setAnimals((current) =>
        current.filter((a) => a.id !== parsed.data.animal.id)
      )
      setAnimalLosses((current) => [parsed.data.loss, ...current])

      if (parsed.data.lot) {
        setLots((current) =>
          current.map((lot) =>
            lot.id === parsed.data.lot?.id ? parsed.data.lot : lot
          )
        )
      }

      setDraft(emptyDraft)
      toast.success("Baixa registrada com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de baixas.")
      toast.error("Nao foi possivel conectar a API de baixas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <>
      <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Registrar baixa</CardTitle>
          <CardDescription>Lance perdas ou mortes por animal.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            {error && (
              <Alert variant="destructive">
                <AlertTitle>Erro na baixa</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <SelectField
                items={animalItems}
                label="Animal"
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, animal_id: value }))
                }
                value={draft.animal_id}
              />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                <SelectField
                  items={lossTypeItems}
                  label="Tipo de baixa"
                  onValueChange={(value) =>
                    setDraft((current) => ({ ...current, loss_type: value }))
                  }
                  value={draft.loss_type}
                />
                <Field>
                  <FieldLabel htmlFor="loss-date">Data</FieldLabel>
                  <Input
                    id="loss-date"
                    onChange={(e) =>
                      setDraft((current) => ({
                        ...current,
                        occurred_on: e.target.value,
                      }))
                    }
                    required
                    type="date"
                    value={draft.occurred_on}
                  />
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="loss-reason">Motivo</FieldLabel>
                <Textarea
                  id="loss-reason"
                  maxLength={240}
                  onChange={(e) =>
                    setDraft((current) => ({ ...current, reason: e.target.value }))
                  }
                  required
                  value={draft.reason}
                />
              </Field>
            </FieldGroup>
            <Button disabled={isPending || !animals.length} type="submit">
              {isPending ? (
                <LoaderCircleIcon className="animate-spin" data-icon="inline-start" />
              ) : (
                <SkullIcon data-icon="inline-start" />
              )}
              Registrar baixa
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historico de baixas</CardTitle>
          <CardDescription>
            {allLosses.length}{" "}
            {allLosses.length === 1 ? "registro" : "registros"}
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
              placeholder="Buscar por DIA, tag, motivo..."
              type="search"
              value={search}
            />
          </div>
          <div className="overflow-x-auto">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Animal</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead className="text-right">Data</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLosses.length ? (
                  filteredLosses.map((loss) => (
                    <TableRow key={loss.id}>
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">{loss.label}</span>
                          <span className="text-xs text-muted-foreground">
                            {loss.sublabel}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={lossVariant(loss.loss_type)}>
                          {animalLossTypeLabels[loss.loss_type]}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {loss.reason}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatDate(loss.occurred_on)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            onClick={() => startEdit(loss)}
                            size="icon"
                            title="Editar"
                            variant="ghost"
                          >
                            <PencilIcon aria-hidden="true" />
                          </Button>
                          <ConfirmAction
                            confirmLabel="Excluir"
                            description={
                              loss.source === "lot"
                                ? `A baixa de ${formatInteger(loss.quantity)} cabecas sera removida e o saldo voltara para o lote.`
                                : "A baixa sera removida, o animal sera reativado e o saldo do lote sera devolvido quando houver vinculo."
                            }
                            onConfirm={() => deleteLoss(loss)}
                            title="Excluir baixa?"
                          >
                            <Button
                              size="icon"
                              title="Excluir"
                              variant="ghost"
                            >
                              <Trash2Icon
                                aria-hidden="true"
                                className="text-destructive"
                              />
                            </Button>
                          </ConfirmAction>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      className="h-24 text-center text-muted-foreground"
                      colSpan={5}
                    >
                      {search
                        ? `Nenhuma baixa encontrada para "${search}".`
                        : "Nenhuma baixa registrada."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      </div>

      <Dialog
        onOpenChange={(open) => {
          if (!open) cancelEdit()
        }}
        open={editingLoss !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar baixa</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                items={lossTypeItems}
                label="Tipo de baixa"
                onValueChange={(value) =>
                  setEditDraft((current) => ({ ...current, loss_type: value }))
                }
                value={editDraft.loss_type}
              />
              <Field>
                <FieldLabel htmlFor="edit-loss-date">Data</FieldLabel>
                <Input
                  id="edit-loss-date"
                  onChange={(e) =>
                    setEditDraft((current) => ({
                      ...current,
                      occurred_on: e.target.value,
                    }))
                  }
                  required
                  type="date"
                  value={editDraft.occurred_on}
                />
              </Field>
            </div>
            {editingLoss?.source === "lot" && (
              <Field>
                <FieldLabel htmlFor="edit-loss-quantity">Quantidade</FieldLabel>
                <Input
                  id="edit-loss-quantity"
                  min={1}
                  onChange={(e) =>
                    setEditDraft((current) => ({
                      ...current,
                      quantity: e.target.value,
                    }))
                  }
                  required
                  type="number"
                  value={editDraft.quantity}
                />
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="edit-loss-reason">Motivo</FieldLabel>
              <Textarea
                id="edit-loss-reason"
                maxLength={240}
                onChange={(e) =>
                  setEditDraft((current) => ({
                    ...current,
                    reason: e.target.value,
                  }))
                }
                required
                value={editDraft.reason}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose disabled={isPending}>Cancelar</DialogClose>
            <Button disabled={isPending} onClick={handleSaveEdit}>
              {isPending ? (
                <LoaderCircleIcon
                  className="animate-spin"
                  data-icon="inline-start"
                />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
