"use client"

import { useMemo, useState } from "react"
import {
  CheckIcon,
  LayoutListIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  UsersIcon,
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
import { Checkbox } from "@/components/ui/checkbox"
import { CurrencyInput } from "@/components/ui/currency-input"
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { apiErrorMessage, readResponseJson } from "@/lib/client/api"
import {
  animalLotAgeRangeLabels,
  animalLotSexLabels,
  animalSpeciesLabels,
  expenseAllocationMethodLabels,
  expenseAllocationMethods,
  expenseResponseSchema,
} from "@/lib/schemas/agro"
import type {
  Animal,
  AnimalBreed,
  AnimalLot,
  Expense,
  ExpenseAllocation,
  ExpenseAllocationMethod,
} from "@/lib/supabase/database.types"

type ExpensesManagerProps = {
  animals: Animal[]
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

type EditDraft = {
  amount: string
  description: string
  expense_date: string
}

type ViewMode = "lote" | "animal"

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

function expenseToEditDraft(expense: Expense): EditDraft {
  return {
    amount: String(expense.amount),
    description: expense.description,
    expense_date: expense.expense_date,
  }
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

function formatAnimalIdentifier(animal: Animal): string {
  return animal.dia ?? animal.tag
}

function formatLotProfile(
  lot: AnimalLot,
  breedNameById: Map<string, string>
): string {
  return `${breedNameById.get(lot.breed_id) ?? "Raca removida"} / ${
    animalSpeciesLabels[lot.species]
  } / ${animalLotSexLabels[lot.sex]} / ${
    animalLotAgeRangeLabels[lot.age_range]
  } meses`
}

function formatAnimalStatus(animal: Animal | null): string {
  if (!animal) {
    return "Sem cadastro individual"
  }

  if (animal.is_active) {
    return "Ativo"
  }

  if (animal.exit_reason?.startsWith("Venda")) {
    return "Vendido"
  }

  return animal.exit_reason ?? "Inativo"
}

type LotCostSummary = {
  allocatedExpenses: number
  currentCostPerAnimal: number
  initialCostPerAnimal: number
  isEncerrado: boolean
  lot: AnimalLot
  totalCost: number
}

type AnimalCostScope = "active" | "historico"

type AnimalCostRow = {
  allocatedExpenses: number
  animal: Animal | null
  id: string
  identifier: string
  initialCost: number
  profile: string
  status: string
  tag: string | null
  totalCost: number
}

type CostTableProps = {
  animalsByLotId: Map<string, Animal[]>
  breedNameById: Map<string, string>
  scope: AnimalCostScope
  summaries: LotCostSummary[]
  viewMode: ViewMode
}

function CostTable({
  animalsByLotId,
  breedNameById,
  scope,
  summaries,
  viewMode,
}: CostTableProps) {
  if (viewMode === "animal") {
    const animalRows = summaries
      .flatMap<AnimalCostRow>((summary) => {
        const lotAnimals = animalsByLotId.get(summary.lot.id) ?? []
        const scopedAnimals =
          scope === "active"
            ? lotAnimals.filter((animal) => animal.is_active)
            : lotAnimals
        const expectedCount =
          scope === "active"
            ? summary.lot.quantity
            : Math.max(summary.lot.initial_quantity, summary.lot.quantity)
        const displayCount = Math.max(scopedAnimals.length, expectedCount)
        const denominator = Math.max(1, displayCount)
        const initialCost = safeDivide(summary.lot.initial_cost, denominator)
        const allocatedExpenses = safeDivide(
          summary.allocatedExpenses,
          denominator
        )
        const totalCost = safeDivide(summary.totalCost, denominator)
        const profile = formatLotProfile(summary.lot, breedNameById)
        const rows: AnimalCostRow[] = scopedAnimals.map((animal) => ({
          allocatedExpenses,
          animal,
          id: animal.id,
          identifier: formatAnimalIdentifier(animal),
          initialCost,
          profile,
          status: formatAnimalStatus(animal),
          tag: animal.tag,
          totalCost,
        }))
        const missingCount = Math.max(0, expectedCount - scopedAnimals.length)

        for (let index = 0; index < missingCount; index += 1) {
          const animalNumber = scopedAnimals.length + index + 1
          rows.push({
            allocatedExpenses,
            animal: null,
            id: `${summary.lot.id}__animal-${animalNumber}`,
            identifier: `Animal ${String(animalNumber).padStart(3, "0")}`,
            initialCost,
            profile,
            status: "Sem cadastro individual",
            tag: null,
            totalCost,
          })
        }

        return rows
      })
      .sort(
        (a, b) =>
          a.profile.localeCompare(b.profile) ||
          a.identifier.localeCompare(b.identifier) ||
          a.id.localeCompare(b.id)
      )

    return (
      <Table className="min-w-[860px]">
        <TableHeader>
          <TableRow>
            <TableHead>Animal</TableHead>
            <TableHead>Perfil</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Custo inicial</TableHead>
            <TableHead className="text-right">Despesas</TableHead>
            <TableHead className="text-right">Custo total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {animalRows.length ? (
            animalRows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{row.identifier}</span>
                    {row.tag && row.tag !== row.identifier && (
                      <span className="text-xs text-muted-foreground">
                        {row.tag}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {row.profile}
                </TableCell>
                <TableCell>
                  <Badge variant={row.animal?.is_active ? "secondary" : "outline"}>
                    {row.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(row.initialCost)}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(row.allocatedExpenses)}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(row.totalCost)}
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                className="h-28 text-center text-muted-foreground"
                colSpan={6}
              >
                Nenhum animal disponivel.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    )
  }

  return (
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
        {summaries.length ? (
          summaries.map((summary) => (
            <TableRow key={summary.lot.id}>
              <TableCell>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{summary.lot.name}</span>
                    {summary.isEncerrado && (
                      <Badge variant="secondary">Encerrado</Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {breedNameById.get(summary.lot.breed_id) ?? "Raca removida"}
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                {summary.isEncerrado ? (
                  <span className="text-muted-foreground">
                    0 / {formatNumber(summary.lot.initial_quantity)}
                  </span>
                ) : (
                  formatNumber(summary.lot.quantity)
                )}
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
              Nenhum lote disponivel.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}

export function ExpensesManager({
  animals,
  breeds,
  initialAllocations,
  initialExpenses,
  lots,
}: ExpensesManagerProps) {
  const [allocations, setAllocations] = useState(initialAllocations)
  const [draft, setDraft] = useState<ExpenseDraft>(emptyDraft)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [editDraft, setEditDraft] = useState<EditDraft>({ amount: "", description: "", expense_date: "" })
  const [error, setError] = useState<string | null>(null)
  const [expenses, setExpenses] = useState(initialExpenses)
  const [isPending, setIsPending] = useState(false)
  const [expenseSearch, setExpenseSearch] = useState("")
  const [viewMode, setViewMode] = useState<ViewMode>("lote")

  const breedNameById = useMemo(() => {
    return new Map(breeds.map((breed) => [breed.id, breed.name]))
  }, [breeds])

  const lotNameById = useMemo(() => {
    return new Map(lots.map((lot) => [lot.id, lot.name]))
  }, [lots])

  const animalsByLotId = useMemo(() => {
    const grouped = new Map<string, Animal[]>()

    animals.forEach((animal) => {
      if (!animal.lot_id) {
        return
      }

      const current = grouped.get(animal.lot_id) ?? []
      current.push(animal)
      grouped.set(animal.lot_id, current)
    })

    grouped.forEach((lotAnimals) => {
      lotAnimals.sort(
        (a, b) =>
          formatAnimalIdentifier(a).localeCompare(formatAnimalIdentifier(b)) ||
          a.id.localeCompare(b.id)
      )
    })

    return grouped
  }, [animals])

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
        const isEncerrado = lot.quantity === 0
        const effectiveQuantity = isEncerrado ? lot.initial_quantity : lot.quantity

        return {
          allocatedExpenses,
          currentCostPerAnimal: safeDivide(totalCost, effectiveQuantity),
          initialCostPerAnimal: safeDivide(lot.initial_cost, lot.initial_quantity),
          isEncerrado,
          lot,
          totalCost,
        }
      }),
    [allocatedAmountByLotId, lots]
  )

  const activeSummaries = useMemo(
    () => lotCostSummaries.filter((s) => !s.isEncerrado),
    [lotCostSummaries]
  )

  const activeAnimalCount = useMemo(
    () =>
      activeSummaries.reduce((total, summary) => {
        const activeAnimals =
          animalsByLotId.get(summary.lot.id)?.filter((animal) => animal.is_active)
            .length ?? 0

        return total + Math.max(summary.lot.quantity, activeAnimals)
      }, 0),
    [activeSummaries, animalsByLotId]
  )

  const historyAnimalCount = useMemo(
    () =>
      lotCostSummaries.reduce((total, summary) => {
        const lotAnimals = animalsByLotId.get(summary.lot.id)?.length ?? 0

        return (
          total +
          Math.max(summary.lot.initial_quantity, summary.lot.quantity, lotAnimals)
        )
      }, 0),
    [animalsByLotId, lotCostSummaries]
  )

  const activeLots = useMemo(
    () => lots.filter((lot) => lot.quantity > 0),
    [lots]
  )

  const selectedLots = activeLots.filter((lot) => draft.lot_ids.includes(lot.id))
  const selectedBasis = selectedLots.reduce((total, lot) => {
    const basis =
      draft.allocation_method === "cabecas"
        ? lot.quantity
        : lot.quantity * lot.entry_weight_kg

    return total + basis
  }, 0)

  const filteredExpenses = useMemo(() => {
    const term = expenseSearch.trim().toLowerCase()
    return term
      ? expenses.filter((e) => e.description.toLowerCase().includes(term))
      : expenses
  }, [expenses, expenseSearch])

  function toggleLot(lotId: string, checked: boolean) {
    setDraft((current) => ({
      ...current,
      lot_ids: checked
        ? [...current.lot_ids, lotId]
        : current.lot_ids.filter((id) => id !== lotId),
    }))
  }

  function startEdit(expense: Expense) {
    setEditDraft(expenseToEditDraft(expense))
    setEditingExpense(expense)
  }

  function cancelEdit() {
    setEditingExpense(null)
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
        const message = apiErrorMessage(body, "Não foi possível salvar a despesa.")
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
      toast.success("Despesa lançada e rateada com sucesso.")
    } catch {
      setError("Não foi possível conectar a API de despesas.")
      toast.error("Não foi possível conectar a API de despesas.")
    } finally {
      setIsPending(false)
    }
  }

  async function handleSaveEdit() {
    if (!editingExpense) return
    setIsPending(true)

    const payload = {
      amount: Number(editDraft.amount),
      description: editDraft.description,
      expense_date: editDraft.expense_date,
    }

    try {
      const response = await fetch(`/api/expenses/${editingExpense.id}`, {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível atualizar a despesa.")
        toast.error(message)
        return
      }

      const parsed = expenseResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error("A API retornou uma despesa em formato inesperado.")
        return
      }

      setExpenses((current) =>
        current.map((exp) =>
          exp.id === parsed.data.expense.id ? parsed.data.expense : exp
        )
      )
      setAllocations((current) => [
        ...current.filter((a) => a.expense_id !== parsed.data.expense.id),
        ...parsed.data.allocations,
      ])
      cancelEdit()
      toast.success("Despesa atualizada com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de despesas.")
    } finally {
      setIsPending(false)
    }
  }

  async function deleteExpense(expense: Expense) {
    try {
      const response = await fetch(`/api/expenses/${expense.id}`, { method: "DELETE" })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Não foi possível remover a despesa.")
        toast.error(message)
        return
      }

      setExpenses((current) => current.filter((item) => item.id !== expense.id))
      setAllocations((current) =>
        current.filter((alloc) => alloc.expense_id !== expense.id)
      )
      if (editingExpense?.id === expense.id) cancelEdit()
      toast.success("Despesa removida com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de despesas.")
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card className="min-w-0">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-1">
              <CardTitle>Custo consolidado</CardTitle>
              <CardDescription>
                Custo inicial, despesas acumuladas e custo por animal.
              </CardDescription>
            </div>
            <div className="flex items-center gap-1 rounded-lg border p-0.5 w-fit">
              <Button
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => setViewMode("lote")}
                size="sm"
                variant={viewMode === "lote" ? "default" : "ghost"}
              >
                <LayoutListIcon className="size-3.5" />
                Por lote
              </Button>
              <Button
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => setViewMode("animal")}
                size="sm"
                variant={viewMode === "animal" ? "default" : "ghost"}
              >
                <UsersIcon className="size-3.5" />
                Por animal
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="ativo">
            <TabsList className="mb-4">
              <TabsTrigger value="ativo">
                Rebanho ativo
                {(viewMode === "animal" ? activeAnimalCount : activeSummaries.length) > 0 && (
                  <Badge className="ml-1.5" variant="secondary">
                    {viewMode === "animal" ? activeAnimalCount : activeSummaries.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="historico">
                Histórico
                {(viewMode === "animal" ? historyAnimalCount : lotCostSummaries.length) > 0 && (
                  <Badge className="ml-1.5" variant="secondary">
                    {viewMode === "animal" ? historyAnimalCount : lotCostSummaries.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="ativo">
              <div className="overflow-x-auto">
                <CostTable
                  animalsByLotId={animalsByLotId}
                  breedNameById={breedNameById}
                  scope="active"
                  summaries={activeSummaries}
                  viewMode={viewMode}
                />
              </div>
            </TabsContent>
            <TabsContent value="historico">
              <div className="overflow-x-auto">
                <CostTable
                  animalsByLotId={animalsByLotId}
                  breedNameById={breedNameById}
                  scope="historico"
                  summaries={lotCostSummaries}
                  viewMode={viewMode}
                />
              </div>
            </TabsContent>
          </Tabs>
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
                  <FieldLabel htmlFor="expense-description">Descrição</FieldLabel>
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
                    <CurrencyInput
                      id="expense-amount"
                      onChange={(value) =>
                        setDraft((current) => ({
                          ...current,
                          amount: value,
                        }))
                      }
                      placeholder="R$ 0,00"
                      required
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
                placeholder="Buscar por descrição..."
                type="search"
                value={expenseSearch}
              />
            </div>
            <Table className="min-w-[800px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Despesa</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead>Rateio</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExpenses.length ? (
                  filteredExpenses.map((expense) => {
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
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              onClick={() => startEdit(expense)}
                              size="icon"
                              title="Editar"
                              variant="ghost"
                            >
                              <PencilIcon aria-hidden="true" className="size-4" />
                            </Button>
                            <ConfirmAction
                              confirmLabel="Excluir"
                              description={`A despesa "${expense.description}" sera removida e os valores rateados revertidos.`}
                              onConfirm={() => deleteExpense(expense)}
                              title="Excluir despesa?"
                            >
                              <Button
                                size="icon"
                                title="Excluir"
                                variant="ghost"
                              >
                                <Trash2Icon aria-hidden="true" className="size-4 text-destructive" />
                              </Button>
                            </ConfirmAction>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      className="h-28 text-center text-muted-foreground"
                      colSpan={5}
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

      {/* Edit dialog */}
      <Dialog
        onOpenChange={(open) => { if (!open) cancelEdit() }}
        open={editingExpense !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar despesa</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-expense-description">Descrição</FieldLabel>
              <Input
                id="edit-expense-description"
                maxLength={160}
                onChange={(e) =>
                  setEditDraft((d) => ({ ...d, description: e.target.value }))
                }
                required
                value={editDraft.description}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="edit-expense-date">Data</FieldLabel>
                <Input
                  id="edit-expense-date"
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, expense_date: e.target.value }))
                  }
                  required
                  type="date"
                  value={editDraft.expense_date}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="edit-expense-amount">Valor total</FieldLabel>
                <CurrencyInput
                  id="edit-expense-amount"
                  onChange={(value) =>
                    setEditDraft((d) => ({ ...d, amount: value }))
                  }
                  placeholder="R$ 0,00"
                  required
                  value={editDraft.amount}
                />
              </Field>
            </div>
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
