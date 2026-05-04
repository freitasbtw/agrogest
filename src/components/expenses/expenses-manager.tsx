"use client"

import { useMemo, useState } from "react"
import {
  BadgeDollarSignIcon,
  CalculatorIcon,
  LoaderCircleIcon,
  PlusIcon,
  SearchIcon,
  TrendingUpIcon,
  WeightIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
  expenseAllocationMethodLabels,
  expenseAllocationMethods,
  expenseResponseSchema,
} from "@/lib/schemas/agro"
import type {
  AnimalBreed,
  AnimalLot,
  Expense,
  ExpenseAllocation,
  ExpenseAllocationMethod,
} from "@/lib/supabase/database.types"

type ExpensesManagerProps = {
  breeds: AnimalBreed[]
  initialAllocations: ExpenseAllocation[]
  initialExpenses: Expense[]
  lots: AnimalLot[]
}

type ExpenseDraft = {
  allocation_method: ExpenseAllocationMethod
  amount: string
  description: string
  expense_date: string
  lot_ids: string[]
}

type SelectItemOption<T extends string> = {
  label: string
  value: T
}

const emptyDraft: ExpenseDraft = {
  allocation_method: "cabecas",
  amount: "",
  description: "",
  expense_date: "",
  lot_ids: [],
}

const allocationMethodItems = expenseAllocationMethods.map((method) => ({
  label: expenseAllocationMethodLabels[method],
  value: method,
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

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    style: "currency",
  }).format(value)
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`))
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)
}

function safeDivide(total: number, quantity: number): number {
  return quantity > 0 ? total / quantity : 0
}

export function ExpensesManager({
  breeds,
  initialAllocations,
  initialExpenses,
  lots,
}: ExpensesManagerProps) {
  const [allocations, setAllocations] = useState(initialAllocations)
  const [draft, setDraft] = useState<ExpenseDraft>(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [expenses, setExpenses] = useState(initialExpenses)
  const [isPending, setIsPending] = useState(false)
  const [expenseSearch, setExpenseSearch] = useState("")

  const breedNameById = useMemo(() => {
    return new Map(breeds.map((breed) => [breed.id, breed.name]))
  }, [breeds])

  const lotNameById = useMemo(() => {
    return new Map(lots.map((lot) => [lot.id, lot.name]))
  }, [lots])

  const allocationsByExpenseId = useMemo(() => {
    const grouped = new Map<string, ExpenseAllocation[]>()

    allocations.forEach((allocation) => {
      const current = grouped.get(allocation.expense_id) ?? []
      current.push(allocation)
      grouped.set(allocation.expense_id, current)
    })

    return grouped
  }, [allocations])

  const allocatedAmountByLotId = useMemo(() => {
    const grouped = new Map<string, number>()

    allocations.forEach((allocation) => {
      grouped.set(
        allocation.lot_id,
        (grouped.get(allocation.lot_id) ?? 0) + allocation.allocated_amount
      )
    })

    return grouped
  }, [allocations])

  const lotCostSummaries = useMemo(
    () =>
      lots.map((lot) => {
        const allocatedExpenses = allocatedAmountByLotId.get(lot.id) ?? 0
        const totalCost = lot.initial_cost + allocatedExpenses

        return {
          allocatedExpenses,
          currentCostPerAnimal: safeDivide(totalCost, lot.quantity),
          initialCostPerAnimal: safeDivide(lot.initial_cost, lot.initial_quantity),
          lot,
          totalCost,
        }
      }),
    [allocatedAmountByLotId, lots]
  )

  const activeLots = useMemo(
    () => lots.filter((lot) => lot.quantity > 0),
    [lots]
  )

  const costTotals = useMemo(() => {
    const initialCost = lotCostSummaries.reduce(
      (total, summary) => total + summary.lot.initial_cost,
      0
    )
    const allocatedExpenses = lotCostSummaries.reduce(
      (total, summary) => total + summary.allocatedExpenses,
      0
    )
    const currentQuantity = lots.reduce((total, lot) => total + lot.quantity, 0)
    const totalCost = initialCost + allocatedExpenses

    return {
      allocatedExpenses,
      currentCostPerAnimal: safeDivide(totalCost, currentQuantity),
      currentQuantity,
      initialCost,
      totalCost,
    }
  }, [lotCostSummaries, lots])

  const selectedLots = activeLots.filter((lot) => draft.lot_ids.includes(lot.id))
  const selectedBasis = selectedLots.reduce((total, lot) => {
    const basis =
      draft.allocation_method === "cabecas"
        ? lot.quantity
        : lot.quantity * lot.entry_weight_kg

    return total + basis
  }, 0)

  function toggleLot(lotId: string, checked: boolean) {
    setDraft((current) => ({
      ...current,
      lot_ids: checked
        ? [...current.lot_ids, lotId]
        : current.lot_ids.filter((id) => id !== lotId),
    }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (draft.lot_ids.length === 0) {
      setError("Selecione ao menos um lote para rateio.")
      return
    }

    setIsPending(true)

    const payload = {
      allocation_method: draft.allocation_method,
      amount: Number(draft.amount),
      description: draft.description,
      expense_date: draft.expense_date,
      lot_ids: draft.lot_ids,
    }

    try {
      const response = await fetch("/api/expenses", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel salvar a despesa.")
        setError(message)
        toast.error(message)
        return
      }

      const parsed = expenseResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou uma despesa em formato inesperado.")
        toast.error("A API retornou uma despesa em formato inesperado.")
        return
      }

      setExpenses((current) => [parsed.data.expense, ...current])
      setAllocations((current) => [...parsed.data.allocations, ...current])
      setDraft(emptyDraft)
      toast.success("Despesa lancada e rateada com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de despesas.")
      toast.error("Nao foi possivel conectar a API de despesas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Custo inicial</CardTitle>
            <CardDescription>Soma de entrada dos lotes</CardDescription>
            <CardAction>
              <BadgeDollarSignIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(costTotals.initialCost)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Despesas</CardTitle>
            <CardDescription>Custos alocados aos lotes</CardDescription>
            <CardAction>
              <CalculatorIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(costTotals.allocatedExpenses)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Custo atualizado</CardTitle>
            <CardDescription>Entrada mais despesas</CardDescription>
            <CardAction>
              <TrendingUpIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(costTotals.totalCost)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Custo por animal</CardTitle>
            <CardDescription>{formatNumber(costTotals.currentQuantity)} cabecas</CardDescription>
            <CardAction>
              <WeightIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(costTotals.currentCostPerAnimal)}
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Custo consolidado por lote</CardTitle>
          <CardDescription>
            Custo inicial, despesas acumuladas e custo atualizado por animal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table className="min-w-[920px]">
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead className="text-right">Cabecas</TableHead>
                <TableHead className="text-right">Custo inicial</TableHead>
                <TableHead className="text-right">Despesas</TableHead>
                <TableHead className="text-right">Custo total</TableHead>
                <TableHead className="text-right">Inicial/animal</TableHead>
                <TableHead className="text-right">Atual/animal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lotCostSummaries.length ? (
                lotCostSummaries.map((summary) => (
                  <TableRow key={summary.lot.id}>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{summary.lot.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {breedNameById.get(summary.lot.breed_id) ?? "Raca removida"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatNumber(summary.lot.quantity)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(summary.lot.initial_cost)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(summary.allocatedExpenses)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(summary.totalCost)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(summary.initialCostPerAnimal)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(summary.currentCostPerAnimal)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    className="h-28 text-center text-muted-foreground"
                    colSpan={7}
                  >
                    Nenhum lote disponivel para consolidacao de custos.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(320px,420px)_1fr]">
        <Card>
        <CardHeader>
          <CardTitle>Nova despesa do lote</CardTitle>
          <CardDescription>
            O valor sera vinculado aos lotes escolhidos e entrara no custo atualizado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            {error && (
              <Alert variant="destructive">
                <AlertTitle>Erro no rateio</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="expense-description">Descricao</FieldLabel>
                <Input
                  id="expense-description"
                  maxLength={160}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  required
                  value={draft.description}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="expense-date">Data</FieldLabel>
                  <Input
                    id="expense-date"
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        expense_date: event.target.value,
                      }))
                    }
                    required
                    type="date"
                    value={draft.expense_date}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="expense-amount">Valor total</FieldLabel>
                  <Input
                    id="expense-amount"
                    min="0.01"
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        amount: event.target.value,
                      }))
                    }
                    required
                    step="0.01"
                    type="number"
                    value={draft.amount}
                  />
                </Field>
              </div>
              <SelectField
                items={allocationMethodItems}
                label="Rateio proporcional"
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    allocation_method: value,
                  }))
                }
                value={draft.allocation_method}
              />
              <Field>
                <FieldLabel>Lotes selecionados</FieldLabel>
                <div className="flex max-h-72 flex-col gap-2 overflow-y-auto rounded-lg border p-2">
                  {activeLots.length ? (
                    activeLots.map((lot) => (
                      <label
                        className="flex items-start gap-3 rounded-lg p-2 hover:bg-muted/50"
                        key={lot.id}
                      >
                        <Checkbox
                          checked={draft.lot_ids.includes(lot.id)}
                          onCheckedChange={(checked) => toggleLot(lot.id, checked)}
                        />
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="font-medium">{lot.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {breedNameById.get(lot.breed_id) ?? "Raca removida"} /{" "}
                            {formatNumber(lot.quantity)} cabecas /{" "}
                            {formatNumber(lot.quantity * lot.entry_weight_kg)} kg
                          </span>
                        </span>
                      </label>
                    ))
                  ) : (
                    <div className="p-3 text-sm text-muted-foreground">
                      Nenhum lote disponivel.
                    </div>
                  )}
                </div>
              </Field>
            </FieldGroup>
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-muted-foreground">
                Base: {formatNumber(selectedBasis)}
              </div>
              <Button disabled={isPending || !activeLots.length} type="submit">
                {isPending ? (
                  <LoaderCircleIcon data-icon="inline-start" />
                ) : (
                  <PlusIcon data-icon="inline-start" />
                )}
                Lancar despesa
              </Button>
            </div>
          </form>
        </CardContent>
        </Card>

        <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Despesas lancadas</CardTitle>
          <CardDescription>
            {expenses.length} despesas com rateio proporcional.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="relative max-w-xs">
            <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              className="pl-8"
              onChange={(e) => setExpenseSearch(e.target.value)}
              placeholder="Buscar por descricao..."
              type="search"
              value={expenseSearch}
            />
          </div>
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead>Despesa</TableHead>
                <TableHead>Metodo</TableHead>
                <TableHead>Rateio</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.filter((e) => {
                const term = expenseSearch.trim().toLowerCase()
                return !term || e.description.toLowerCase().includes(term)
              }).length ? (
                expenses.filter((e) => {
                  const term = expenseSearch.trim().toLowerCase()
                  return !term || e.description.toLowerCase().includes(term)
                }).map((expense) => {
                  const expenseAllocations =
                    allocationsByExpenseId.get(expense.id) ?? []

                  return (
                    <TableRow key={expense.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium">{expense.description}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(expense.expense_date)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {expenseAllocationMethodLabels[expense.allocation_method]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          {expenseAllocations.map((allocation) => (
                            <span
                              className="text-xs text-muted-foreground"
                              key={allocation.id}
                            >
                              {lotNameById.get(allocation.lot_id) ?? "Lote removido"}:{" "}
                              {formatCurrency(allocation.allocated_amount)}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(expense.amount)}
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell
                    className="h-28 text-center text-muted-foreground"
                    colSpan={4}
                  >
                    {expenseSearch
                      ? `Nenhuma despesa encontrada para "${expenseSearch}".`
                      : "Nenhuma despesa lancada."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        </Card>
      </div>
    </div>
  )
}
