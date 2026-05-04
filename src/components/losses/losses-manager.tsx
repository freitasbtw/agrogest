"use client"

import { useMemo, useState } from "react"
import {
  BeefIcon,
  LayersIcon,
  LoaderCircleIcon,
  SearchIcon,
  SkullIcon,
} from "lucide-react"
import { toast } from "sonner"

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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  animalLossResponseSchema,
  animalLossTypeLabels,
  animalLossTypes,
  animalLotLossResponseSchema,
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

type LotLossDraft = {
  loss_type: AnimalLossType
  lot_id: string
  occurred_on: string
  quantity: string
  reason: string
}

type SelectItemOption<T extends string> = {
  label: string
  value: T
}

const noAnimalValue = "selecione-animal"
const noLotValue = "selecione-lote"

const emptyAnimalLossDraft: AnimalLossDraft = {
  animal_id: noAnimalValue,
  loss_type: "morte",
  occurred_on: "",
  reason: "",
}

const emptyLotLossDraft: LotLossDraft = {
  loss_type: "morte",
  lot_id: noLotValue,
  occurred_on: "",
  quantity: "",
  reason: "",
}

const lossTypeItems = animalLossTypes.map((lossType) => ({
  label: animalLossTypeLabels[lossType],
  value: lossType,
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
        onValueChange={(nextValue) => {
          if (nextValue !== null) {
            onValueChange(nextValue)
          }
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
  if (!value) {
    return "Sem data"
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`))
}

function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
}

function lossVariant(lossType: AnimalLossType): "destructive" | "secondary" {
  return lossType === "morte" ? "destructive" : "secondary"
}

function displayDia(value: string | null): string {
  return value ?? "DIA pendente"
}

export function LossesManager({
  initialAnimalLosses,
  initialAnimals,
  initialLotLosses,
  initialLots,
}: LossesManagerProps) {
  const [animals, setAnimals] = useState(initialAnimals)
  const [animalDraft, setAnimalDraft] =
    useState<AnimalLossDraft>(emptyAnimalLossDraft)
  const [animalError, setAnimalError] = useState<string | null>(null)
  const [animalLosses, setAnimalLosses] = useState(initialAnimalLosses)
  const [isAnimalPending, setIsAnimalPending] = useState(false)
  const [isLotPending, setIsLotPending] = useState(false)
  const [lotDraft, setLotDraft] = useState<LotLossDraft>(emptyLotLossDraft)
  const [lotError, setLotError] = useState<string | null>(null)
  const [lotLosses, setLotLosses] = useState(initialLotLosses)
  const [lots, setLots] = useState(initialLots)
  const [animalLossSearch, setAnimalLossSearch] = useState("")
  const [lotLossSearch, setLotLossSearch] = useState("")

  const lotNameById = useMemo(() => {
    return new Map(lots.map((lot) => [lot.id, lot.name]))
  }, [lots])

  const activeLots = useMemo(
    () => lots.filter((lot) => lot.quantity > 0),
    [lots]
  )

  const animalItems = useMemo(
    () => [
      { label: "Selecione um animal", value: noAnimalValue },
      ...animals.map((animal) => ({
        label: `${displayDia(animal.dia)} - ${animal.tag}`,
        value: animal.id,
      })),
    ],
    [animals]
  )

  const lotItems = useMemo(
    () => [
      { label: "Selecione um lote", value: noLotValue },
      ...activeLots.map((lot) => ({
        label: `${lot.name} (${formatInteger(lot.quantity)} cabecas)`,
        value: lot.id,
      })),
    ],
    [activeLots]
  )

  const activeLotBalance = useMemo(
    () => lots.reduce((total, lot) => total + lot.quantity, 0),
    [lots]
  )

  async function handleAnimalLossSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAnimalError(null)

    if (animalDraft.animal_id === noAnimalValue) {
      setAnimalError("Selecione um animal para registrar a baixa.")
      return
    }

    setIsAnimalPending(true)

    const payload = {
      loss_type: animalDraft.loss_type,
      occurred_on: animalDraft.occurred_on,
      reason: animalDraft.reason,
    }

    try {
      const response = await fetch(
        `/api/animals/${animalDraft.animal_id}/losses`,
        {
          body: JSON.stringify(payload),
          headers: { "Content-Type": "application/json" },
          method: "POST",
        }
      )
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(
          body,
          "Nao foi possivel registrar a baixa do animal."
        )
        setAnimalError(message)
        toast.error(message)
        return
      }

      const parsed = animalLossResponseSchema.safeParse(body)

      if (!parsed.success) {
        setAnimalError("A API retornou uma baixa em formato inesperado.")
        toast.error("A API retornou uma baixa em formato inesperado.")
        return
      }

      setAnimals((current) =>
        current.filter((animal) => animal.id !== parsed.data.animal.id)
      )
      setAnimalLosses((current) => [parsed.data.loss, ...current])

      if (parsed.data.lot) {
        setLots((current) =>
          current.map((lot) =>
            lot.id === parsed.data.lot?.id ? parsed.data.lot : lot
          )
        )
      }

      setAnimalDraft(emptyAnimalLossDraft)
      toast.success("Baixa individual registrada com sucesso.")
    } catch {
      setAnimalError("Nao foi possivel conectar a API de baixas.")
      toast.error("Nao foi possivel conectar a API de baixas.")
    } finally {
      setIsAnimalPending(false)
    }
  }

  async function handleLotLossSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLotError(null)

    if (lotDraft.lot_id === noLotValue) {
      setLotError("Selecione um lote para registrar a baixa.")
      return
    }

    setIsLotPending(true)

    const payload = {
      loss_type: lotDraft.loss_type,
      occurred_on: lotDraft.occurred_on,
      quantity: Number(lotDraft.quantity),
      reason: lotDraft.reason,
    }

    try {
      const response = await fetch(`/api/animal-lots/${lotDraft.lot_id}/losses`, {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel registrar a baixa.")
        setLotError(message)
        toast.error(message)
        return
      }

      const parsed = animalLotLossResponseSchema.safeParse(body)

      if (!parsed.success) {
        setLotError("A API retornou uma baixa em formato inesperado.")
        toast.error("A API retornou uma baixa em formato inesperado.")
        return
      }

      setLots((current) =>
        current.map((lot) =>
          lot.id === parsed.data.lot.id ? parsed.data.lot : lot
        )
      )
      setLotLosses((current) => [parsed.data.loss, ...current])
      setLotDraft(emptyLotLossDraft)
      toast.success("Baixa do lote registrada com sucesso.")
    } catch {
      setLotError("Nao foi possivel conectar a API de baixas.")
      toast.error("Nao foi possivel conectar a API de baixas.")
    } finally {
      setIsLotPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Animais ativos</CardTitle>
            <CardDescription>Disponiveis para baixa individual</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(animals.length)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Saldo em lotes</CardTitle>
            <CardDescription>Cabecas ainda ativas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(activeLotBalance)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Baixas individuais</CardTitle>
            <CardDescription>Perdas e mortes por DIA</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(animalLosses.length)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Baixas em lote</CardTitle>
            <CardDescription>Registros por grupo</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(lotLosses.length)}
            </div>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Registrar baixa</CardTitle>
            <CardDescription>
              Lance perdas ou mortes por animal individual ou por lote.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="animal">
              <TabsList className="w-full justify-stretch">
                <TabsTrigger className="flex-1" value="animal">
                  <BeefIcon data-icon="inline-start" />
                  Animal
                </TabsTrigger>
                <TabsTrigger className="flex-1" value="lot">
                  <LayersIcon data-icon="inline-start" />
                  Lote
                </TabsTrigger>
              </TabsList>

              <TabsContent value="animal">
                <form
                  className="flex flex-col gap-5"
                  onSubmit={handleAnimalLossSubmit}
                >
                  {animalError && (
                    <Alert variant="destructive">
                      <AlertTitle>Erro na baixa</AlertTitle>
                      <AlertDescription>{animalError}</AlertDescription>
                    </Alert>
                  )}
                  <FieldGroup>
                    <SelectField
                      items={animalItems}
                      label="Animal"
                      onValueChange={(value) =>
                        setAnimalDraft((current) => ({
                          ...current,
                          animal_id: value,
                        }))
                      }
                      value={animalDraft.animal_id}
                    />
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                      <SelectField
                        items={lossTypeItems}
                        label="Tipo de baixa"
                        onValueChange={(value) =>
                          setAnimalDraft((current) => ({
                            ...current,
                            loss_type: value,
                          }))
                        }
                        value={animalDraft.loss_type}
                      />
                      <Field>
                        <FieldLabel htmlFor="animal-loss-date">Data</FieldLabel>
                        <Input
                          id="animal-loss-date"
                          onChange={(event) =>
                            setAnimalDraft((current) => ({
                              ...current,
                              occurred_on: event.target.value,
                            }))
                          }
                          required
                          type="date"
                          value={animalDraft.occurred_on}
                        />
                      </Field>
                    </div>
                    <Field>
                      <FieldLabel htmlFor="animal-loss-reason">Motivo</FieldLabel>
                      <Textarea
                        id="animal-loss-reason"
                        maxLength={240}
                        onChange={(event) =>
                          setAnimalDraft((current) => ({
                            ...current,
                            reason: event.target.value,
                          }))
                        }
                        required
                        value={animalDraft.reason}
                      />
                    </Field>
                  </FieldGroup>
                  <Button disabled={isAnimalPending || !animals.length} type="submit">
                    {isAnimalPending ? (
                      <LoaderCircleIcon data-icon="inline-start" />
                    ) : (
                      <SkullIcon data-icon="inline-start" />
                    )}
                    Registrar baixa individual
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="lot">
                <form className="flex flex-col gap-5" onSubmit={handleLotLossSubmit}>
                  {lotError && (
                    <Alert variant="destructive">
                      <AlertTitle>Erro na baixa</AlertTitle>
                      <AlertDescription>{lotError}</AlertDescription>
                    </Alert>
                  )}
                  <FieldGroup>
                    <SelectField
                      items={lotItems}
                      label="Lote"
                      onValueChange={(value) =>
                        setLotDraft((current) => ({ ...current, lot_id: value }))
                      }
                      value={lotDraft.lot_id}
                    />
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                      <SelectField
                        items={lossTypeItems}
                        label="Tipo de baixa"
                        onValueChange={(value) =>
                          setLotDraft((current) => ({
                            ...current,
                            loss_type: value,
                          }))
                        }
                        value={lotDraft.loss_type}
                      />
                      <Field>
                        <FieldLabel htmlFor="lot-loss-quantity">
                          Quantidade
                        </FieldLabel>
                        <Input
                          id="lot-loss-quantity"
                          min="1"
                          onChange={(event) =>
                            setLotDraft((current) => ({
                              ...current,
                              quantity: event.target.value,
                            }))
                          }
                          required
                          step="1"
                          type="number"
                          value={lotDraft.quantity}
                        />
                      </Field>
                    </div>
                    <Field>
                      <FieldLabel htmlFor="lot-loss-date">Data</FieldLabel>
                      <Input
                        id="lot-loss-date"
                        onChange={(event) =>
                          setLotDraft((current) => ({
                            ...current,
                            occurred_on: event.target.value,
                          }))
                        }
                        required
                        type="date"
                        value={lotDraft.occurred_on}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="lot-loss-reason">Motivo</FieldLabel>
                      <Textarea
                        id="lot-loss-reason"
                        maxLength={240}
                        onChange={(event) =>
                          setLotDraft((current) => ({
                            ...current,
                            reason: event.target.value,
                          }))
                        }
                        required
                        value={lotDraft.reason}
                      />
                    </Field>
                  </FieldGroup>
                  <Button disabled={isLotPending || !lots.length} type="submit">
                    {isLotPending ? (
                      <LoaderCircleIcon data-icon="inline-start" />
                    ) : (
                      <SkullIcon data-icon="inline-start" />
                    )}
                    Registrar baixa do lote
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Historico individual</CardTitle>
              <CardDescription>
                {animalLosses.length} registros por animal.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="relative max-w-xs">
                <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  onChange={(e) => setAnimalLossSearch(e.target.value)}
                  placeholder="Buscar por DIA, motivo..."
                  type="search"
                  value={animalLossSearch}
                />
              </div>
              <Table className="min-w-[680px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Animal</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead className="text-right">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {animalLosses.filter((l) => {
                    const term = animalLossSearch.trim().toLowerCase()
                    return !term || displayDia(l.dia).toLowerCase().includes(term) || l.reason.toLowerCase().includes(term) || l.tag.toLowerCase().includes(term)
                  }).length ? (
                    animalLosses.filter((l) => {
                      const term = animalLossSearch.trim().toLowerCase()
                      return !term || displayDia(l.dia).toLowerCase().includes(term) || l.reason.toLowerCase().includes(term) || l.tag.toLowerCase().includes(term)
                    }).map((loss) => (
                      <TableRow key={loss.id}>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="font-medium">
                              {displayDia(loss.dia)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {loss.tag}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {loss.lot_id
                                ? lotNameById.get(loss.lot_id) ?? "Lote removido"
                                : "Sem lote"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={lossVariant(loss.loss_type)}>
                            {animalLossTypeLabels[loss.loss_type]}
                          </Badge>
                        </TableCell>
                        <TableCell>{loss.reason}</TableCell>
                        <TableCell className="text-right">
                          {formatDate(loss.occurred_on)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        className="h-24 text-center text-muted-foreground"
                        colSpan={4}
                      >
                        {animalLossSearch
                          ? `Nenhuma baixa encontrada para "${animalLossSearch}".`
                          : "Nenhuma baixa individual registrada."}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Historico por lote</CardTitle>
              <CardDescription>
                {lotLosses.length} registros por lote.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="relative max-w-xs">
                <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  onChange={(e) => setLotLossSearch(e.target.value)}
                  placeholder="Buscar por lote, motivo..."
                  type="search"
                  value={lotLossSearch}
                />
              </div>
              <Table className="min-w-[680px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Lote</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead className="text-right">Quantidade</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lotLosses.filter((l) => {
                    const term = lotLossSearch.trim().toLowerCase()
                    return !term || (lotNameById.get(l.lot_id) ?? "").toLowerCase().includes(term) || l.reason.toLowerCase().includes(term)
                  }).length ? (
                    lotLosses.filter((l) => {
                      const term = lotLossSearch.trim().toLowerCase()
                      return !term || (lotNameById.get(l.lot_id) ?? "").toLowerCase().includes(term) || l.reason.toLowerCase().includes(term)
                    }).map((loss) => (
                      <TableRow key={loss.id}>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="font-medium">
                              {lotNameById.get(loss.lot_id) ?? "Lote removido"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(loss.occurred_on)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={lossVariant(loss.loss_type)}>
                            {animalLossTypeLabels[loss.loss_type]}
                          </Badge>
                        </TableCell>
                        <TableCell>{loss.reason}</TableCell>
                        <TableCell className="text-right">
                          {formatInteger(loss.quantity)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        className="h-24 text-center text-muted-foreground"
                        colSpan={4}
                      >
                        {lotLossSearch
                          ? `Nenhuma baixa encontrada para "${lotLossSearch}".`
                          : "Nenhuma baixa por lote registrada."}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
