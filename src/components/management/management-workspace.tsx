"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeftIcon,
  BeefIcon,
  CircleDollarSignIcon,
  HistoryIcon,
  LayersIcon,
  LayoutListIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  ReceiptTextIcon,
  SearchIcon,
  SkullIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ConfirmAction } from "@/components/confirm-action"
import { SelectField } from "@/components/shared/select-field"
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { prependItem, removeById, replaceById } from "@/lib/client/collections"
import type { ManagementData } from "@/lib/data/management"
import {
  buildManagementLotRows,
  buildManagementMetrics,
} from "@/lib/domain/management"
import { calculateBreakEvenPricePerArroba } from "@/lib/domain/finance"
import type { FarmPermissionScope } from "@/lib/domain/farm-permissions"
import {
  animalHealthStatuses,
  animalHealthStatusLabels,
  animalLossTypeLabels,
  animalLossTypes,
  animalLotAgeRangeLabels,
  animalLotAgeRanges,
  animalLotCreateResponseSchema,
  animalLotEntryTypeLabels,
  animalLotEntryTypes,
  animalLotLossMutationResponseSchema,
  animalLotLossResponseSchema,
  animalLotSexLabels,
  animalLotSexes,
  animalLossMutationResponseSchema,
  animalLossResponseSchema,
  animalResponseSchema,
  animalSpecies,
  animalSpeciesLabels,
  expenseAllocationMethodLabels,
  expenseAllocationMethods,
  expenseResponseSchema,
  lotSaleMutationResponseSchema,
} from "@/lib/schemas/agro"
import type {
  Animal,
  AnimalBreed,
  AnimalHealthStatus,
  AnimalLoss,
  AnimalLossType,
  AnimalLot,
  AnimalLotAgeRange,
  AnimalLotEntryType,
  AnimalLotLoss,
  AnimalLotSex,
  AnimalSpecies,
  Expense,
  ExpenseAllocation,
  ExpenseAllocationMethod,
  Farm,
  LotSale,
} from "@/lib/supabase/database.types"
import { cn } from "@/lib/utils"

type ManagementWorkspaceProps = {
  access: {
    readableScopes: FarmPermissionScope[]
    writableScopes: FarmPermissionScope[]
  }
  data: ManagementData
  initialArea?: string
}

type ActionDialog =
  | "animalChoice"
  | "animal"
  | "lot"
  | "loss"
  | "expense"
  | "sale"
  | null
type DetailTab = "summary" | "animals" | "losses" | "expenses" | "sales"
type WorkspaceMode = "lots" | "animals" | "history"
type LotStatusFilter = "all" | "active" | "closed"

type HistoryRow = {
  amountLabel: string
  date: string
  id: string
  label: string
  lotId: string | null
  source: "loss" | "expense" | "sale"
  sublabel: string
}

type LossEditTarget =
  | { loss: AnimalLotLoss; source: "lot" }
  | { loss: AnimalLoss; source: "animal" }

type LossEditResult =
  | { loss: AnimalLotLoss; lot: AnimalLot; source: "lot" }
  | {
      animal?: Animal | null
      loss: AnimalLoss
      lot?: AnimalLot | null
      source: "animal"
    }

const managementAreas = ["animals", "losses", "expenses", "sales"] as const
const noFarmValue = "sem-fazenda"
const noBreedValue = "selecione-raca"
const noLotValue = "sem-lote"
const noAnimalValue = "selecione-animal"

function currentDateKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    style: "currency",
  }).format(value)
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Sem data"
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

function displayAnimal(animal: Pick<Animal, "dia" | "tag">): string {
  return animal.dia ?? animal.tag
}

function activeAreaFromInput(value: string | undefined): DetailTab {
  return managementAreas.includes(value as (typeof managementAreas)[number])
    ? (value as DetailTab)
    : "summary"
}

function optionItems<T extends string>(
  values: readonly T[],
  labels: Record<T, string>
) {
  return values.map((value) => ({
    label: labels[value],
    value,
  }))
}

function replaceOrPrepend<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some((candidate) => candidate.id === item.id)
    ? replaceById(items, item)
    : prependItem(items, item)
}

function filterByTerm(parts: Array<string | number | null | undefined>, term: string) {
  const normalized = term.trim().toLowerCase()
  if (!normalized) return true

  return parts.some((part) => String(part ?? "").toLowerCase().includes(normalized))
}

export function ManagementWorkspace({
  access,
  data,
  initialArea,
}: ManagementWorkspaceProps) {
  const router = useRouter()
  const [animals, setAnimals] = useState(data.animals)
  const [lots, setLots] = useState(data.lots)
  const [animalLosses, setAnimalLosses] = useState(data.animalLosses)
  const [lotLosses, setLotLosses] = useState(data.lotLosses)
  const [expenses, setExpenses] = useState(data.expenses)
  const [allocations, setAllocations] = useState(data.allocations)
  const [sales, setSales] = useState(data.sales)
  const [selectedLotId, setSelectedLotId] = useState<string | null>(
    data.lots.find((lot) => lot.quantity > 0)?.id ?? data.lots[0]?.id ?? null
  )
  const [detailTab, setDetailTab] = useState<DetailTab>(
    activeAreaFromInput(initialArea)
  )
  const [mode, setMode] = useState<WorkspaceMode>("lots")
  const [statusFilter, setStatusFilter] = useState<LotStatusFilter>("active")
  const [search, setSearch] = useState("")
  const [actionDialog, setActionDialog] = useState<ActionDialog>(null)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [editingLoss, setEditingLoss] = useState<LossEditTarget | null>(null)
  const [editingSale, setEditingSale] = useState<LotSale | null>(null)
  const [fromChoice, setFromChoice] = useState(false)

  const readableScopes = useMemo(
    () => new Set(access.readableScopes),
    [access.readableScopes]
  )
  const writableScopes = useMemo(
    () => new Set(access.writableScopes),
    [access.writableScopes]
  )
  const canRead = (scope: FarmPermissionScope) => readableScopes.has(scope)
  const canWrite = (scope: FarmPermissionScope) => writableScopes.has(scope)
  const selectedLot = lots.find((lot) => lot.id === selectedLotId) ?? null
  const breedNameById = useMemo(
    () => new Map(data.breeds.map((breed) => [breed.id, breed.name])),
    [data.breeds]
  )
  const farmNameById = useMemo(
    () => new Map(data.farms.map((farm) => [farm.id, farm.name])),
    [data.farms]
  )
  const expenseById = useMemo(
    () => new Map(expenses.map((expense) => [expense.id, expense])),
    [expenses]
  )
  const lotRows = useMemo(
    () =>
      buildManagementLotRows({
        allocations,
        animalLosses,
        animals,
        lotLosses,
        lots,
        sales,
      }),
    [allocations, animalLosses, animals, lotLosses, lots, sales]
  )
  const lotRowById = useMemo(
    () => new Map(lotRows.map((row) => [row.lotId, row])),
    [lotRows]
  )
  const metrics = useMemo(
    () =>
      buildManagementMetrics({
        allocations,
        animalLosses,
        animals,
        expenses,
        lotLosses,
        lots,
        sales,
      }),
    [allocations, animalLosses, animals, expenses, lotLosses, lots, sales]
  )
  const activeLots = useMemo(
    () => lots.filter((lot) => lot.quantity > 0),
    [lots]
  )
  const selectedLotAnimals = useMemo(
    () => animals.filter((animal) => animal.lot_id === selectedLotId),
    [animals, selectedLotId]
  )
  const selectedLotLosses = useMemo(
    () => ({
      animal: animalLosses.filter((loss) => loss.lot_id === selectedLotId),
      lot: lotLosses.filter((loss) => loss.lot_id === selectedLotId),
    }),
    [animalLosses, lotLosses, selectedLotId]
  )
  const selectedLotAllocations = useMemo(
    () => allocations.filter((allocation) => allocation.lot_id === selectedLotId),
    [allocations, selectedLotId]
  )
  const selectedLotSales = useMemo(
    () => sales.filter((sale) => sale.lot_id === selectedLotId),
    [sales, selectedLotId]
  )
  const historyRows = useMemo<HistoryRow[]>(() => {
    const saleRows = sales.map((sale) => ({
      amountLabel: formatCurrency(
        (sale.quantity_sold * sale.average_weight_kg * sale.price_per_arroba) /
          15
      ),
      date: sale.sale_date,
      id: `sale-${sale.id}`,
      label: "Venda",
      lotId: sale.lot_id,
      source: "sale" as const,
      sublabel: sale.buyer_name,
    }))
    const expenseRows = expenses.flatMap((expense) => {
      const expenseAllocations = allocations.filter(
        (allocation) => allocation.expense_id === expense.id
      )

      return expenseAllocations.map((allocation) => ({
        amountLabel: formatCurrency(allocation.allocated_amount),
        date: expense.expense_date,
        id: `expense-${allocation.id}`,
        label: "Despesa",
        lotId: allocation.lot_id,
        source: "expense" as const,
        sublabel: expense.description,
      }))
    })
    const animalLossRows = animalLosses.map((loss) => ({
      amountLabel: "1 cabeca",
      date: loss.occurred_on,
      id: `animal-loss-${loss.id}`,
      label: animalLossTypeLabels[loss.loss_type],
      lotId: loss.lot_id,
      source: "loss" as const,
      sublabel: loss.reason,
    }))
    const lotLossRows = lotLosses.map((loss) => ({
      amountLabel: `${formatNumber(loss.quantity)} cabecas`,
      date: loss.occurred_on,
      id: `lot-loss-${loss.id}`,
      label: animalLossTypeLabels[loss.loss_type],
      lotId: loss.lot_id,
      source: "loss" as const,
      sublabel: loss.reason,
    }))

    return [...saleRows, ...expenseRows, ...animalLossRows, ...lotLossRows].sort(
      (a, b) => b.date.localeCompare(a.date)
    )
  }, [allocations, animalLosses, expenses, lotLosses, sales])

  const filteredLotRows = useMemo(() => {
    return lotRows.filter((row) => {
      const lot = lots.find((item) => item.id === row.lotId)
      if (statusFilter === "active" && row.quantity <= 0) return false
      if (statusFilter === "closed" && row.quantity > 0) return false

      return filterByTerm(
        [
          row.name,
          lot?.farm_id ? farmNameById.get(lot.farm_id) : null,
          lot?.breed_id ? breedNameById.get(lot.breed_id) : null,
          row.quantity,
          row.soldQuantity,
        ],
        search
      )
    })
  }, [breedNameById, farmNameById, lotRows, lots, search, statusFilter])

  const filteredAnimals = useMemo(
    () =>
      animals.filter((animal) =>
        filterByTerm(
          [
            animal.tag,
            animal.dia,
            animalSpeciesLabels[animal.species],
            animal.breed_id ? breedNameById.get(animal.breed_id) : null,
            animal.lot_id
              ? lots.find((lot) => lot.id === animal.lot_id)?.name
              : "Animal avulso",
          ],
          search
        )
      ),
    [animals, breedNameById, lots, search]
  )
  const filteredHistory = useMemo(
    () =>
      historyRows.filter((row) =>
        filterByTerm(
          [
            row.label,
            row.sublabel,
            row.lotId ? lots.find((lot) => lot.id === row.lotId)?.name : null,
          ],
          search
        )
      ),
    [historyRows, lots, search]
  )

  function openAction(action: Exclude<ActionDialog, null>) {
    setFromChoice(false)
    setActionDialog(action)
    if (action === "loss") setDetailTab("losses")
    if (action === "expense") setDetailTab("expenses")
    if (action === "sale") setDetailTab("sales")
    if (action === "animal" || action === "lot" || action === "animalChoice")
      setDetailTab("animals")
  }

  function closeAction() {
    setActionDialog(null)
    setFromChoice(false)
  }

  function pickAnimalKind(kind: "animal" | "lot") {
    setFromChoice(true)
    setActionDialog(kind)
  }

  function refreshServerState() {
    router.refresh()
  }

  async function deleteSale(sale: LotSale) {
    const response = await fetch("/api/lot-sales", {
      body: JSON.stringify({ sale_id: sale.id }),
      headers: { "Content-Type": "application/json" },
      method: "DELETE",
    })
    const body = await readResponseJson(response)

    if (!response.ok) {
      toast.error(apiErrorMessage(body, "Nao foi possivel desfazer a venda."))
      return
    }

    const parsed = lotSaleMutationResponseSchema.safeParse(body)

    if (!parsed.success) {
      toast.error("A API retornou uma venda em formato inesperado.")
      return
    }

    setSales((current) => removeById(current, parsed.data.sale.id))
    setLots((current) => replaceById(current, parsed.data.lot))
    refreshServerState()
    toast.success("Venda desfeita com sucesso.")
  }

  function handleExpenseUpdated(payload: {
    allocations: ExpenseAllocation[]
    expense: Expense
  }) {
    setExpenses((current) => replaceById(current, payload.expense))
    setAllocations((current) => [
      ...payload.allocations,
      ...current.filter(
        (allocation) => allocation.expense_id !== payload.expense.id
      ),
    ])
    setEditingExpense(null)
    refreshServerState()
  }

  async function deleteExpense(expense: Expense) {
    const response = await fetch(`/api/expenses/${expense.id}`, {
      method: "DELETE",
    })
    const body = await readResponseJson(response)

    if (!response.ok) {
      toast.error(apiErrorMessage(body, "Nao foi possivel remover a despesa."))
      return
    }

    setExpenses((current) => removeById(current, expense.id))
    setAllocations((current) =>
      current.filter((allocation) => allocation.expense_id !== expense.id)
    )
    if (editingExpense?.id === expense.id) {
      setEditingExpense(null)
    }
    refreshServerState()
    toast.success("Despesa excluida com sucesso.")
  }

  function handleLossUpdated(payload: LossEditResult) {
    if (payload.source === "lot") {
      setLotLosses((current) => replaceById(current, payload.loss))
      setLots((current) => replaceById(current, payload.lot))
    } else {
      setAnimalLosses((current) => replaceById(current, payload.loss))
      if (payload.animal) {
        setAnimals((current) => replaceOrPrepend(current, payload.animal!))
      }
      if (payload.lot) {
        setLots((current) => replaceById(current, payload.lot!))
      }
    }

    setEditingLoss(null)
    refreshServerState()
  }

  async function deleteLoss(target: LossEditTarget) {
    const endpoint =
      target.source === "lot"
        ? `/api/animal-lot-losses/${target.loss.id}`
        : `/api/animal-losses/${target.loss.id}`
    const response = await fetch(endpoint, { method: "DELETE" })
    const body = await readResponseJson(response)

    if (!response.ok) {
      toast.error(apiErrorMessage(body, "Nao foi possivel excluir a baixa."))
      return
    }

    if (target.source === "lot") {
      const parsed = animalLotLossMutationResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error("A API retornou uma baixa em formato inesperado.")
        return
      }

      setLotLosses((current) => removeById(current, parsed.data.loss.id))
      setLots((current) => replaceById(current, parsed.data.lot))
    } else {
      const parsed = animalLossMutationResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error("A API retornou uma baixa em formato inesperado.")
        return
      }

      setAnimalLosses((current) => removeById(current, parsed.data.loss.id))
      if (parsed.data.animal) {
        setAnimals((current) => replaceOrPrepend(current, parsed.data.animal!))
      }
      if (parsed.data.lot) {
        setLots((current) => replaceById(current, parsed.data.lot!))
      }
    }

    if (
      editingLoss?.source === target.source &&
      editingLoss.loss.id === target.loss.id
    ) {
      setEditingLoss(null)
    }
    refreshServerState()
    toast.success("Baixa excluida com sucesso.")
  }

  function handleSaleUpdated(payload: { lot: AnimalLot; sale: LotSale }) {
    setSales((current) => replaceById(current, payload.sale))
    setLots((current) => replaceById(current, payload.lot))
    setSelectedLotId(payload.lot.id)
    setEditingSale(null)
    refreshServerState()
  }

  const selectedRow = selectedLotId ? lotRowById.get(selectedLotId) : null

  return (
    <div className="flex flex-col gap-5">
      <section className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        <MetricBlock label="Cabecas ativas" value={formatNumber(metrics.activeHeads)} />
        <MetricBlock label="Lotes ativos" value={formatNumber(metrics.activeLots)} />
        <MetricBlock label="Baixas" value={formatNumber(metrics.lossesCount)} />
        <MetricBlock label="Despesas" value={formatCurrency(metrics.expensesTotal)} />
        <MetricBlock label="Vendas" value={formatNumber(metrics.salesCount)} />
        <MetricBlock label="Resultado" value={formatCurrency(metrics.realizedResult)} />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <CardTitle>Operacao</CardTitle>
                <CardDescription>
                  Busque, selecione um lote e registre movimentos sem trocar de tela.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {canRead("animals") && (
                  <Button
                    disabled={!canWrite("animals")}
                    onClick={() => openAction("animalChoice")}
                    size="sm"
                    variant="outline"
                  >
                    <BeefIcon data-icon="inline-start" />
                    Cadastrar animal
                  </Button>
                )}
                {canRead("losses") && (
                  <Button
                    disabled={!canWrite("losses")}
                    onClick={() => openAction("loss")}
                    size="sm"
                    variant="outline"
                  >
                    <SkullIcon data-icon="inline-start" />
                    Registrar baixa
                  </Button>
                )}
                {canRead("expenses") && (
                  <Button
                    disabled={!canWrite("expenses")}
                    onClick={() => openAction("expense")}
                    size="sm"
                    variant="outline"
                  >
                    <ReceiptTextIcon data-icon="inline-start" />
                    Lancar despesa
                  </Button>
                )}
                {canRead("sales") && (
                  <Button
                    disabled={!canWrite("sales")}
                    onClick={() => openAction("sale")}
                    size="sm"
                  >
                    <CircleDollarSignIcon data-icon="inline-start" />
                    Registrar venda
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full max-w-md">
                <SearchIcon
                  aria-hidden="true"
                  className="absolute left-2.5 top-2.5 size-4 text-muted-foreground"
                />
                <Input
                  className="pl-8"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar por lote, animal, comprador, motivo..."
                  type="search"
                  value={search}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <SegmentedButton
                  active={mode === "lots"}
                  icon={LayoutListIcon}
                  label="Lotes"
                  onClick={() => setMode("lots")}
                />
                <SegmentedButton
                  active={mode === "animals"}
                  icon={UsersIcon}
                  label="Animais"
                  onClick={() => setMode("animals")}
                />
                <SegmentedButton
                  active={mode === "history"}
                  icon={HistoryIcon}
                  label="Historico"
                  onClick={() => setMode("history")}
                />
              </div>
            </div>

            {mode === "lots" && (
              <>
                <div className="flex flex-wrap gap-2">
                  <StatusButton
                    active={statusFilter === "active"}
                    label="Ativos"
                    onClick={() => setStatusFilter("active")}
                  />
                  <StatusButton
                    active={statusFilter === "closed"}
                    label="Encerrados"
                    onClick={() => setStatusFilter("closed")}
                  />
                  <StatusButton
                    active={statusFilter === "all"}
                    label="Todos"
                    onClick={() => setStatusFilter("all")}
                  />
                </div>
                <LotsTable
                  breedNameById={breedNameById}
                  farmNameById={farmNameById}
                  lots={lots}
                  onSelect={(lotId) => setSelectedLotId(lotId)}
                  rows={filteredLotRows}
                  selectedLotId={selectedLotId}
                />
              </>
            )}

            {mode === "animals" && (
              <AnimalsTable
                animals={filteredAnimals}
                breedNameById={breedNameById}
                lots={lots}
                onSelectLot={(lotId) => setSelectedLotId(lotId)}
              />
            )}

            {mode === "history" && (
              <HistoryTable
                lots={lots}
                onSelectLot={(lotId) => setSelectedLotId(lotId)}
                rows={filteredHistory}
              />
            )}
          </CardContent>
        </Card>

        <LotDetailPanel
          allocations={selectedLotAllocations}
          animals={selectedLotAnimals}
          animalLosses={selectedLotLosses.animal}
          breedNameById={breedNameById}
          canRead={canRead}
          canWrite={canWrite}
          deleteExpense={deleteExpense}
          deleteLoss={deleteLoss}
          deleteSale={deleteSale}
          detailTab={detailTab}
          expenseById={expenseById}
          lot={selectedLot}
          lotLosses={selectedLotLosses.lot}
          onAction={openAction}
          onEditExpense={setEditingExpense}
          onEditLoss={setEditingLoss}
          onEditSale={setEditingSale}
          row={selectedRow}
          sales={selectedLotSales}
          setDetailTab={setDetailTab}
        />
      </section>

      <Dialog open={actionDialog !== null} onOpenChange={(open) => !open && closeAction()}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{actionTitle(actionDialog)}</DialogTitle>
            <DialogDescription>
              {actionDialog === "animalChoice"
                ? "Escolha como deseja cadastrar no rebanho."
                : selectedLot
                  ? `Contexto atual: ${selectedLot.name}.`
                  : "Sem lote selecionado; escolha o destino dentro do formulario."}
            </DialogDescription>
          </DialogHeader>

          {actionDialog === "animalChoice" && (
            <AnimalKindPicker onPick={pickAnimalKind} />
          )}
          {actionDialog === "animal" && (
            <AnimalForm
              breeds={data.breeds}
              farms={data.farms}
              lots={lots}
              onBack={fromChoice ? () => setActionDialog("animalChoice") : undefined}
              onCreated={(animal) => {
                setAnimals((current) => prependItem(current, animal))
                refreshServerState()
                closeAction()
              }}
              selectedLot={selectedLot}
            />
          )}
          {actionDialog === "lot" && (
            <LotForm
              breeds={data.breeds}
              farms={data.farms}
              onBack={fromChoice ? () => setActionDialog("animalChoice") : undefined}
              onCreated={({ animals: createdAnimals, lot }) => {
                setLots((current) => prependItem(current, lot))
                if (createdAnimals.length) {
                  setAnimals((current) => [...createdAnimals, ...current])
                }
                setSelectedLotId(lot.id)
                refreshServerState()
                closeAction()
              }}
              selectedFarmId={data.selectedFarmId}
            />
          )}
          {actionDialog === "loss" && (
            <LossForm
              animals={animals}
              lots={lots}
              onAnimalLossCreated={({ animal, loss, lot }) => {
                setAnimalLosses((current) => prependItem(current, loss))
                if (animal) {
                  setAnimals((current) => replaceOrPrepend(current, animal))
                }
                if (lot) {
                  setLots((current) => replaceById(current, lot))
                }
                refreshServerState()
                closeAction()
              }}
              onLotLossCreated={({ loss, lot }) => {
                setLotLosses((current) => prependItem(current, loss))
                setLots((current) => replaceById(current, lot))
                refreshServerState()
                closeAction()
              }}
              selectedLot={selectedLot}
            />
          )}
          {actionDialog === "expense" && (
            <ExpenseForm
              lots={activeLots}
              onCreated={({ allocations: nextAllocations, expense }) => {
                setExpenses((current) => prependItem(current, expense))
                setAllocations((current) => [...nextAllocations, ...current])
                refreshServerState()
                closeAction()
              }}
              selectedLot={selectedLot}
            />
          )}
          {actionDialog === "sale" && (
            <SaleForm
              allocations={allocations}
              lots={activeLots}
              onCreated={({ lot, sale }) => {
                setSales((current) => prependItem(current, sale))
                setLots((current) => replaceById(current, lot))
                setSelectedLotId(lot.id)
                refreshServerState()
                closeAction()
              }}
              selectedLot={selectedLot?.quantity ? selectedLot : null}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingExpense !== null}
        onOpenChange={(open) => !open && setEditingExpense(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar despesa</DialogTitle>
            <DialogDescription>
              Ajuste descricao, data ou valor total da despesa lancada.
            </DialogDescription>
          </DialogHeader>
          {editingExpense && (
            <ExpenseEditForm
              expense={editingExpense}
              onUpdated={handleExpenseUpdated}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingLoss !== null}
        onOpenChange={(open) => !open && setEditingLoss(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar baixa</DialogTitle>
            <DialogDescription>
              Atualize o tipo, data, quantidade ou motivo do lancamento.
            </DialogDescription>
          </DialogHeader>
          {editingLoss && (
            <LossEditForm target={editingLoss} onUpdated={handleLossUpdated} />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingSale !== null}
        onOpenChange={(open) => !open && setEditingSale(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar venda</DialogTitle>
            <DialogDescription>
              Atualize comprador, data, quantidade, pesos e valores da venda.
            </DialogDescription>
          </DialogHeader>
          {editingSale && (
            <SaleEditForm sale={editingSale} onUpdated={handleSaleUpdated} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function MetricBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card px-4 py-3">
      <div className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-heading text-xl font-semibold tabular-nums">
        {value}
      </div>
    </div>
  )
}

function AnimalKindPicker({
  onPick,
}: {
  onPick: (kind: "animal" | "lot") => void
}) {
  return (
    <div className="grid gap-4 py-2 sm:grid-cols-2">
      <AnimalKindCard
        description="Uma cabeca por vez, com identificacao, peso e custo proprios."
        glyph={<BeefIcon className="size-9" />}
        onClick={() => onPick("animal")}
        title="Animal unico"
      />
      <AnimalKindCard
        description="Varias cabecas de uma vez, compartilhando os mesmos dados de entrada."
        glyph={
          <span className="flex items-end justify-center gap-0.5">
            <BeefIcon className="size-5 opacity-50" />
            <BeefIcon className="size-8" />
            <BeefIcon className="size-5 opacity-50" />
          </span>
        }
        onClick={() => onPick("lot")}
        title="Lote"
      />
    </div>
  )
}

function AnimalKindCard({
  description,
  glyph,
  onClick,
  title,
}: {
  description: string
  glyph: React.ReactNode
  onClick: () => void
  title: string
}) {
  return (
    <button
      className={cn(
        "group flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center transition-colors",
        "hover:border-primary hover:bg-accent/40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      )}
      onClick={onClick}
      type="button"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
        {glyph}
      </span>
      <span className="font-heading text-base font-semibold">{title}</span>
      <span className="text-sm text-muted-foreground">{description}</span>
    </button>
  )
}

function SegmentedButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean
  icon: React.ElementType
  label: string
  onClick: () => void
}) {
  return (
    <Button onClick={onClick} size="sm" variant={active ? "default" : "outline"}>
      <Icon data-icon="inline-start" />
      {label}
    </Button>
  )
}

function StatusButton({
  active,
  label,
  onClick,
}: {
  active: boolean
  label: string
  onClick: () => void
}) {
  return (
    <Button onClick={onClick} size="sm" variant={active ? "secondary" : "ghost"}>
      {label}
    </Button>
  )
}

function LotsTable({
  breedNameById,
  farmNameById,
  lots,
  onSelect,
  rows,
  selectedLotId,
}: {
  breedNameById: Map<string, string>
  farmNameById: Map<string, string>
  lots: AnimalLot[]
  onSelect: (lotId: string) => void
  rows: ReturnType<typeof buildManagementLotRows>
  selectedLotId: string | null
}) {
  const lotById = new Map(lots.map((lot) => [lot.id, lot]))

  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[980px]">
        <TableHeader>
          <TableRow>
            <TableHead>Lote</TableHead>
            <TableHead className="text-right">Saldo</TableHead>
            <TableHead className="text-right">Custo</TableHead>
            <TableHead className="text-right">Baixas</TableHead>
            <TableHead className="text-right">Vendas</TableHead>
            <TableHead className="text-right">Liquido</TableHead>
            <TableHead className="text-right">Resultado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length ? (
            rows.map((row) => {
              const lot = lotById.get(row.lotId)
              return (
                <TableRow
                  className={cn(
                    "cursor-pointer",
                    selectedLotId === row.lotId && "bg-muted/60"
                  )}
                  key={row.lotId}
                  onClick={() => onSelect(row.lotId)}
                >
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{row.name}</span>
                        {row.quantity <= 0 && (
                          <Badge variant="secondary">Encerrado</Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {lot?.breed_id
                          ? breedNameById.get(lot.breed_id) ?? "Raca removida"
                          : "Sem raca"}{" "}
                        {lot?.farm_id
                          ? `- ${farmNameById.get(lot.farm_id) ?? "Fazenda"}`
                          : ""}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(row.quantity)} / {formatNumber(row.initialQuantity)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-col gap-1">
                      <span>{formatCurrency(row.totalCost)}</span>
                      <span className="text-xs text-muted-foreground">
                        desp. {formatCurrency(row.allocatedExpenses)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(row.lossQuantity)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(row.soldQuantity)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(row.totalNetRevenue)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(row.realizedResult)}
                  </TableCell>
                </TableRow>
              )
            })
          ) : (
            <TableRow>
              <TableCell className="text-center" colSpan={7}>
                <EmptyState
                  description="Ajuste os filtros ou cadastre um lote para iniciar a operacao."
                  icon={LayersIcon}
                  title="Nenhum lote encontrado"
                />
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

function AnimalsTable({
  animals,
  breedNameById,
  lots,
  onSelectLot,
}: {
  animals: Animal[]
  breedNameById: Map<string, string>
  lots: AnimalLot[]
  onSelectLot: (lotId: string) => void
}) {
  const lotById = new Map(lots.map((lot) => [lot.id, lot]))

  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[860px]">
        <TableHeader>
          <TableRow>
            <TableHead>Animal</TableHead>
            <TableHead>Lote</TableHead>
            <TableHead>Perfil</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Peso</TableHead>
            <TableHead className="text-right">Custo inicial</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {animals.length ? (
            animals.map((animal) => {
              const lot = animal.lot_id ? lotById.get(animal.lot_id) : null
              return (
                <TableRow key={animal.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="font-medium">{displayAnimal(animal)}</span>
                      <span className="text-xs text-muted-foreground">
                        {animal.tag}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {lot ? (
                      <Button
                        onClick={() => onSelectLot(lot.id)}
                        size="sm"
                        variant="ghost"
                      >
                        {lot.name}
                      </Button>
                    ) : (
                      "Animal avulso"
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span>{animalSpeciesLabels[animal.species]}</span>
                      <span className="text-xs text-muted-foreground">
                        {animal.breed_id
                          ? breedNameById.get(animal.breed_id) ?? "Raca removida"
                          : "Sem raca"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={animal.is_active ? "secondary" : "outline"}>
                      {animal.is_active ? "Ativo" : animal.exit_reason ?? "Historico"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(animal.weight_kg)} kg
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(animal.initial_cost)}
                  </TableCell>
                </TableRow>
              )
            })
          ) : (
            <TableRow>
              <TableCell className="text-center" colSpan={6}>
                <EmptyState
                  description="Cadastre um animal unico ou um lote para popular esta visao."
                  icon={BeefIcon}
                  title="Nenhum animal encontrado"
                />
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

function HistoryTable({
  lots,
  onSelectLot,
  rows,
}: {
  lots: AnimalLot[]
  onSelectLot: (lotId: string) => void
  rows: HistoryRow[]
}) {
  const lotById = new Map(lots.map((lot) => [lot.id, lot]))

  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[780px]">
        <TableHeader>
          <TableRow>
            <TableHead>Movimento</TableHead>
            <TableHead>Lote</TableHead>
            <TableHead>Data</TableHead>
            <TableHead className="text-right">Valor / qtd.</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length ? (
            rows.map((row) => {
              const lot = row.lotId ? lotById.get(row.lotId) : null
              return (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="font-medium">{row.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {row.sublabel}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {lot ? (
                      <Button
                        onClick={() => onSelectLot(lot.id)}
                        size="sm"
                        variant="ghost"
                      >
                        {lot.name}
                      </Button>
                    ) : (
                      "Sem lote"
                    )}
                  </TableCell>
                  <TableCell>{formatDate(row.date)}</TableCell>
                  <TableCell className="text-right">{row.amountLabel}</TableCell>
                </TableRow>
              )
            })
          ) : (
            <TableRow>
              <TableCell className="text-center" colSpan={4}>
                <EmptyState
                  description="Baixas, despesas e vendas aparecem aqui conforme forem registradas."
                  icon={HistoryIcon}
                  title="Sem movimentos no historico"
                />
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

function LotDetailPanel({
  allocations,
  animals,
  animalLosses,
  breedNameById,
  canRead,
  canWrite,
  deleteExpense,
  deleteLoss,
  deleteSale,
  detailTab,
  expenseById,
  lot,
  lotLosses,
  onAction,
  onEditExpense,
  onEditLoss,
  onEditSale,
  row,
  sales,
  setDetailTab,
}: {
  allocations: ExpenseAllocation[]
  animals: Animal[]
  animalLosses: AnimalLoss[]
  breedNameById: Map<string, string>
  canRead: (scope: FarmPermissionScope) => boolean
  canWrite: (scope: FarmPermissionScope) => boolean
  deleteExpense: (expense: Expense) => Promise<void>
  deleteLoss: (target: LossEditTarget) => Promise<void>
  deleteSale: (sale: LotSale) => Promise<void>
  detailTab: DetailTab
  expenseById: Map<string, Expense>
  lot: AnimalLot | null
  lotLosses: AnimalLotLoss[]
  onAction: (action: Exclude<ActionDialog, null>) => void
  onEditExpense: (expense: Expense) => void
  onEditLoss: (target: LossEditTarget) => void
  onEditSale: (sale: LotSale) => void
  row: ReturnType<typeof buildManagementLotRows>[number] | null | undefined
  sales: LotSale[]
  setDetailTab: (tab: DetailTab) => void
}) {
  if (!lot || !row) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Detalhe do lote</CardTitle>
          <CardDescription>
            Selecione um lote na lista para ver animais, custos, baixas e vendas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            description="A operacao fica contextual quando um lote esta selecionado."
            icon={LayoutListIcon}
            title="Nenhum lote selecionado"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <div className="flex flex-col gap-3">
          <div>
            <CardTitle>{lot.name}</CardTitle>
            <CardDescription>
              {breedNameById.get(lot.breed_id) ?? "Raca removida"} /{" "}
              {animalSpeciesLabels[lot.species]} / {animalLotSexLabels[lot.sex]}
            </CardDescription>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <MiniStat label="Saldo" value={`${formatNumber(lot.quantity)} cab.`} />
            <MiniStat label="Custo" value={formatCurrency(row.totalCost)} />
            <MiniStat label="Liquido" value={formatCurrency(row.totalNetRevenue)} />
            <MiniStat label="Resultado" value={formatCurrency(row.realizedResult)} />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={detailTab} onValueChange={(value) => setDetailTab(value as DetailTab)}>
          <TabsList className="w-full justify-stretch overflow-x-auto">
            <TabsTrigger value="summary">Resumo</TabsTrigger>
            {canRead("animals") && <TabsTrigger value="animals">Animais</TabsTrigger>}
            {canRead("losses") && <TabsTrigger value="losses">Baixas</TabsTrigger>}
            {canRead("expenses") && <TabsTrigger value="expenses">Despesas</TabsTrigger>}
            {canRead("sales") && <TabsTrigger value="sales">Vendas</TabsTrigger>}
          </TabsList>

          <TabsContent value="summary" className="mt-4">
            <div className="flex flex-col gap-3 text-sm">
              <SummaryLine label="Quantidade inicial" value={`${formatNumber(lot.initial_quantity)} cabecas`} />
              <SummaryLine label="Saldo atual" value={`${formatNumber(lot.quantity)} cabecas`} />
              <SummaryLine label="Custo inicial" value={formatCurrency(lot.initial_cost)} />
              <SummaryLine label="Despesas rateadas" value={formatCurrency(row.allocatedExpenses)} />
              <SummaryLine label="Cabecas vendidas" value={formatNumber(row.soldQuantity)} />
              <SummaryLine label="Baixas" value={formatNumber(row.lossQuantity)} />
            </div>
          </TabsContent>

          <TabsContent value="animals" className="mt-4">
            <CompactAnimalList animals={animals} />
            <Button
              className="mt-4 w-full"
              onClick={() => onAction("animal")}
              variant="outline"
            >
              <PlusIcon data-icon="inline-start" />
              Cadastrar animal neste contexto
            </Button>
          </TabsContent>

          <TabsContent value="losses" className="mt-4">
            <CompactLossList
              animalLosses={animalLosses}
              canWrite={canWrite("losses")}
              deleteLoss={deleteLoss}
              lotLosses={lotLosses}
              onEdit={onEditLoss}
            />
            <Button
              className="mt-4 w-full"
              disabled={!canWrite("losses")}
              onClick={() => onAction("loss")}
            >
              <SkullIcon data-icon="inline-start" />
              Registrar baixa
            </Button>
          </TabsContent>

          <TabsContent value="expenses" className="mt-4">
            <CompactExpenseList
              allocations={allocations}
              canWrite={canWrite("expenses")}
              deleteExpense={deleteExpense}
              expenseById={expenseById}
              onEdit={onEditExpense}
            />
            <Button
              className="mt-4 w-full"
              disabled={!canWrite("expenses")}
              onClick={() => onAction("expense")}
            >
              <ReceiptTextIcon data-icon="inline-start" />
              Lancar despesa
            </Button>
          </TabsContent>

          <TabsContent value="sales" className="mt-4">
            <CompactSalesList
              canWrite={canWrite("sales")}
              deleteSale={deleteSale}
              onEdit={onEditSale}
              sales={sales}
            />
            <Button
              className="mt-4 w-full"
              disabled={!canWrite("sales") || lot.quantity <= 0}
              onClick={() => onAction("sale")}
            >
              <CircleDollarSignIcon data-icon="inline-start" />
              Registrar venda
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-muted/30 p-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium tabular-nums">{value}</div>
    </div>
  )
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b pb-2 last:border-b-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

function CompactAnimalList({ animals }: { animals: Animal[] }) {
  if (!animals.length) {
    return (
      <EmptyState
        description="Este lote ainda nao tem registros individuais carregados."
        icon={BeefIcon}
        title="Sem animais individuais"
      />
    )
  }

  return (
    <div className="flex max-h-72 flex-col divide-y overflow-y-auto rounded-lg border">
      {animals.map((animal) => (
        <div className="flex items-center justify-between gap-3 p-3" key={animal.id}>
          <div className="min-w-0">
            <div className="truncate font-medium">{displayAnimal(animal)}</div>
            <div className="text-xs text-muted-foreground">{animal.tag}</div>
          </div>
          <Badge variant={animal.is_active ? "secondary" : "outline"}>
            {animal.is_active ? "Ativo" : "Historico"}
          </Badge>
        </div>
      ))}
    </div>
  )
}

function CompactLossList({
  animalLosses,
  canWrite,
  deleteLoss,
  lotLosses,
  onEdit,
}: {
  animalLosses: AnimalLoss[]
  canWrite: boolean
  deleteLoss: (target: LossEditTarget) => Promise<void>
  lotLosses: AnimalLotLoss[]
  onEdit: (target: LossEditTarget) => void
}) {
  if (!animalLosses.length && !lotLosses.length) {
    return (
      <EmptyState
        description="As baixas do lote aparecem aqui."
        icon={SkullIcon}
        title="Sem baixas registradas"
      />
    )
  }

  return (
    <div className="flex flex-col divide-y rounded-lg border">
      {lotLosses.map((loss) => (
        <div className="flex items-center justify-between gap-3 p-3" key={loss.id}>
          <div className="min-w-0">
            <div className="font-medium">{animalLossTypeLabels[loss.loss_type]}</div>
            <div className="truncate text-xs text-muted-foreground">
              {loss.reason}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right text-sm">
              <div>{formatNumber(loss.quantity)} cab.</div>
              <div className="text-xs text-muted-foreground">
                {formatDate(loss.occurred_on)}
              </div>
            </div>
            {canWrite && (
              <div className="flex shrink-0 items-center">
                <Button
                  aria-label="Editar baixa"
                  onClick={() => onEdit({ loss, source: "lot" })}
                  size="icon"
                  title="Editar baixa"
                  variant="ghost"
                >
                  <PencilIcon />
                </Button>
                <ConfirmAction
                  confirmLabel="Excluir"
                  description="A baixa sera removida e o saldo do lote sera recalculado."
                  onConfirm={() => deleteLoss({ loss, source: "lot" })}
                  title="Excluir baixa?"
                >
                  <Button
                    aria-label="Excluir baixa"
                    size="icon"
                    title="Excluir baixa"
                    variant="ghost"
                  >
                    <Trash2Icon className="text-destructive" />
                  </Button>
                </ConfirmAction>
              </div>
            )}
          </div>
        </div>
      ))}
      {animalLosses.map((loss) => (
        <div className="flex items-center justify-between gap-3 p-3" key={loss.id}>
          <div className="min-w-0">
            <div className="font-medium">{displayAnimal(loss)}</div>
            <div className="truncate text-xs text-muted-foreground">
              {loss.reason}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right text-sm">
              <div>{animalLossTypeLabels[loss.loss_type]}</div>
              <div className="text-xs text-muted-foreground">
                {formatDate(loss.occurred_on)}
              </div>
            </div>
            {canWrite && (
              <div className="flex shrink-0 items-center">
                <Button
                  aria-label="Editar baixa"
                  onClick={() => onEdit({ loss, source: "animal" })}
                  size="icon"
                  title="Editar baixa"
                  variant="ghost"
                >
                  <PencilIcon />
                </Button>
                <ConfirmAction
                  confirmLabel="Excluir"
                  description="A baixa individual sera removida e o animal sera restaurado quando aplicavel."
                  onConfirm={() => deleteLoss({ loss, source: "animal" })}
                  title="Excluir baixa?"
                >
                  <Button
                    aria-label="Excluir baixa"
                    size="icon"
                    title="Excluir baixa"
                    variant="ghost"
                  >
                    <Trash2Icon className="text-destructive" />
                  </Button>
                </ConfirmAction>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function CompactExpenseList({
  allocations,
  canWrite,
  deleteExpense,
  expenseById,
  onEdit,
}: {
  allocations: ExpenseAllocation[]
  canWrite: boolean
  deleteExpense: (expense: Expense) => Promise<void>
  expenseById: Map<string, Expense>
  onEdit: (expense: Expense) => void
}) {
  if (!allocations.length) {
    return (
      <EmptyState
        description="Despesas rateadas para este lote aparecem aqui."
        icon={ReceiptTextIcon}
        title="Sem despesas no lote"
      />
    )
  }

  return (
    <div className="flex flex-col divide-y rounded-lg border">
      {allocations.map((allocation) => {
        const expense = expenseById.get(allocation.expense_id)
        return (
          <div className="flex items-center justify-between gap-3 p-3" key={allocation.id}>
            <div className="min-w-0">
              <div className="truncate font-medium">
                {expense?.description ?? "Despesa removida"}
              </div>
              <div className="text-xs text-muted-foreground">
                {expense ? formatDate(expense.expense_date) : "Sem data"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right font-medium">
                {formatCurrency(allocation.allocated_amount)}
              </div>
              {canWrite && expense && (
                <div className="flex shrink-0 items-center">
                  <Button
                    aria-label="Editar despesa"
                    onClick={() => onEdit(expense)}
                    size="icon"
                    title="Editar despesa"
                    variant="ghost"
                  >
                    <PencilIcon />
                  </Button>
                  <ConfirmAction
                    confirmLabel="Excluir"
                    description={`A despesa "${expense.description}" sera removida e os valores rateados revertidos.`}
                    onConfirm={() => deleteExpense(expense)}
                    title="Excluir despesa?"
                  >
                    <Button
                      aria-label="Excluir despesa"
                      size="icon"
                      title="Excluir despesa"
                      variant="ghost"
                    >
                      <Trash2Icon className="text-destructive" />
                    </Button>
                  </ConfirmAction>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function CompactSalesList({
  canWrite,
  deleteSale,
  onEdit,
  sales,
}: {
  canWrite: boolean
  deleteSale: (sale: LotSale) => Promise<void>
  onEdit: (sale: LotSale) => void
  sales: LotSale[]
}) {
  if (!sales.length) {
    return (
      <EmptyState
        description="Vendas parciais ou totais deste lote aparecem aqui."
        icon={CircleDollarSignIcon}
        title="Sem vendas registradas"
      />
    )
  }

  return (
    <div className="flex flex-col divide-y rounded-lg border">
      {sales.map((sale) => (
        <div className="flex items-center justify-between gap-3 p-3" key={sale.id}>
          <div className="min-w-0">
            <div className="truncate font-medium">{sale.buyer_name}</div>
            <div className="text-xs text-muted-foreground">
              {formatDate(sale.sale_date)} / {formatNumber(sale.quantity_sold)} cab.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right text-sm font-medium">
              {formatCurrency(
                (sale.quantity_sold * sale.average_weight_kg * sale.price_per_arroba) /
                  15
              )}
            </div>
            {canWrite && (
              <div className="flex shrink-0 items-center">
                <Button
                  aria-label="Editar venda"
                  onClick={() => onEdit(sale)}
                  size="icon"
                  title="Editar venda"
                  variant="ghost"
                >
                  <PencilIcon />
                </Button>
                <ConfirmAction
                  confirmLabel="Excluir"
                  description="A venda sera removida e o saldo do lote sera restaurado."
                  onConfirm={() => deleteSale(sale)}
                  title="Excluir venda?"
                >
                  <Button
                    aria-label="Excluir venda"
                    size="icon"
                    title="Excluir venda"
                    variant="ghost"
                  >
                    <Trash2Icon className="text-destructive" />
                  </Button>
                </ConfirmAction>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function ExpenseEditForm({
  expense,
  onUpdated,
}: {
  expense: Expense
  onUpdated: (payload: { allocations: ExpenseAllocation[]; expense: Expense }) => void
}) {
  const [draft, setDraft] = useState({
    amount: String(expense.amount),
    description: expense.description,
    expense_date: expense.expense_date,
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsPending(true)

    try {
      const response = await fetch(`/api/expenses/${expense.id}`, {
        body: JSON.stringify({
          amount: Number(draft.amount),
          description: draft.description,
          expense_date: draft.expense_date,
        }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Nao foi possivel atualizar a despesa."))
        return
      }

      const parsed = expenseResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou uma despesa em formato inesperado.")
        return
      }

      toast.success("Despesa atualizada com sucesso.")
      onUpdated(parsed.data)
    } catch {
      setError("Nao foi possivel conectar a API de despesas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro na despesa</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="edit-management-expense-description">
            Descricao
          </FieldLabel>
          <Input
            id="edit-management-expense-description"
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
            <FieldLabel htmlFor="edit-management-expense-date">Data</FieldLabel>
            <Input
              id="edit-management-expense-date"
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
            <FieldLabel htmlFor="edit-management-expense-amount">
              Valor total
            </FieldLabel>
            <CurrencyInput
              id="edit-management-expense-amount"
              onChange={(value) =>
                setDraft((current) => ({ ...current, amount: value }))
              }
              required
              value={draft.amount}
            />
          </Field>
        </div>
      </FieldGroup>
      <DialogFooter>
        <DialogClose disabled={isPending}>Cancelar</DialogClose>
        <Button disabled={isPending} type="submit">
          {isPending ? (
            <LoaderCircleIcon data-icon="inline-start" />
          ) : (
            <PencilIcon data-icon="inline-start" />
          )}
          Salvar alteracoes
        </Button>
      </DialogFooter>
    </form>
  )
}

function LossEditForm({
  onUpdated,
  target,
}: {
  onUpdated: (payload: LossEditResult) => void
  target: LossEditTarget
}) {
  const [draft, setDraft] = useState({
    loss_type: target.loss.loss_type,
    occurred_on: target.loss.occurred_on,
    quantity: target.source === "lot" ? String(target.loss.quantity) : "1",
    reason: target.loss.reason,
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsPending(true)

    const endpoint =
      target.source === "lot"
        ? `/api/animal-lot-losses/${target.loss.id}`
        : `/api/animal-losses/${target.loss.id}`
    const payload =
      target.source === "lot"
        ? {
            loss_type: draft.loss_type,
            occurred_on: draft.occurred_on,
            quantity: Number(draft.quantity),
            reason: draft.reason,
          }
        : {
            loss_type: draft.loss_type,
            occurred_on: draft.occurred_on,
            reason: draft.reason,
          }

    try {
      const response = await fetch(endpoint, {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Nao foi possivel atualizar a baixa."))
        return
      }

      if (target.source === "lot") {
        const parsed = animalLotLossMutationResponseSchema.safeParse(body)

        if (!parsed.success) {
          setError("A API retornou uma baixa em formato inesperado.")
          return
        }

        toast.success("Baixa atualizada com sucesso.")
        onUpdated({ ...parsed.data, source: "lot" })
      } else {
        const parsed = animalLossMutationResponseSchema.safeParse(body)

        if (!parsed.success) {
          setError("A API retornou uma baixa em formato inesperado.")
          return
        }

        toast.success("Baixa atualizada com sucesso.")
        onUpdated({ ...parsed.data, source: "animal" })
      }
    } catch {
      setError("Nao foi possivel conectar a API de baixas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro na baixa</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={optionItems(animalLossTypes, animalLossTypeLabels)}
            label="Tipo de baixa"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, loss_type: value }))
            }
            value={draft.loss_type}
          />
          <Field>
            <FieldLabel htmlFor="edit-management-loss-date">Data</FieldLabel>
            <Input
              id="edit-management-loss-date"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  occurred_on: event.target.value,
                }))
              }
              required
              type="date"
              value={draft.occurred_on}
            />
          </Field>
        </div>
        {target.source === "lot" && (
          <Field>
            <FieldLabel htmlFor="edit-management-loss-quantity">
              Quantidade
            </FieldLabel>
            <Input
              id="edit-management-loss-quantity"
              min="1"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  quantity: event.target.value,
                }))
              }
              required
              step="1"
              type="number"
              value={draft.quantity}
            />
          </Field>
        )}
        <Field>
          <FieldLabel htmlFor="edit-management-loss-reason">Motivo</FieldLabel>
          <Textarea
            id="edit-management-loss-reason"
            onChange={(event) =>
              setDraft((current) => ({ ...current, reason: event.target.value }))
            }
            required
            value={draft.reason}
          />
        </Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose disabled={isPending}>Cancelar</DialogClose>
        <Button disabled={isPending} type="submit">
          {isPending ? (
            <LoaderCircleIcon data-icon="inline-start" />
          ) : (
            <PencilIcon data-icon="inline-start" />
          )}
          Salvar alteracoes
        </Button>
      </DialogFooter>
    </form>
  )
}

function SaleEditForm({
  onUpdated,
  sale,
}: {
  onUpdated: (payload: { lot: AnimalLot; sale: LotSale }) => void
  sale: LotSale
}) {
  const [draft, setDraft] = useState({
    average_live_weight_kg: sale.average_live_weight_kg
      ? String(sale.average_live_weight_kg)
      : "",
    average_weight_kg: String(sale.average_weight_kg),
    buyer_name: sale.buyer_name,
    disclassification_discount: String(sale.disclassification_discount),
    price_per_arroba: String(sale.price_per_arroba),
    quantity_sold: String(sale.quantity_sold),
    sale_date: sale.sale_date,
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsPending(true)

    try {
      const response = await fetch("/api/lot-sales", {
        body: JSON.stringify({
          average_live_weight_kg: draft.average_live_weight_kg
            ? Number(draft.average_live_weight_kg)
            : null,
          average_weight_kg: Number(draft.average_weight_kg),
          buyer_name: draft.buyer_name,
          disclassification_discount: Number(
            draft.disclassification_discount || 0
          ),
          price_per_arroba: Number(draft.price_per_arroba),
          quantity_sold: Number(draft.quantity_sold),
          sale_date: draft.sale_date,
          sale_id: sale.id,
        }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Nao foi possivel atualizar a venda."))
        return
      }

      const parsed = lotSaleMutationResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou uma venda em formato inesperado.")
        return
      }

      toast.success("Venda atualizada com sucesso.")
      onUpdated(parsed.data)
    } catch {
      setError("Nao foi possivel conectar a API de vendas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro na venda</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="edit-management-sale-buyer">Comprador</FieldLabel>
          <Input
            id="edit-management-sale-buyer"
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                buyer_name: event.target.value,
              }))
            }
            required
            value={draft.buyer_name}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="edit-management-sale-date">Data</FieldLabel>
            <Input
              id="edit-management-sale-date"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  sale_date: event.target.value,
                }))
              }
              required
              type="date"
              value={draft.sale_date}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="edit-management-sale-quantity">
              Quantidade vendida
            </FieldLabel>
            <Input
              id="edit-management-sale-quantity"
              min="1"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  quantity_sold: event.target.value,
                }))
              }
              required
              step="1"
              type="number"
              value={draft.quantity_sold}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="edit-management-sale-average-weight">
              Peso medio de carcaca
            </FieldLabel>
            <Input
              id="edit-management-sale-average-weight"
              min="1"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  average_weight_kg: event.target.value,
                }))
              }
              required
              step="0.01"
              type="number"
              value={draft.average_weight_kg}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="edit-management-sale-live-weight">
              Peso vivo medio
            </FieldLabel>
            <Input
              id="edit-management-sale-live-weight"
              min="1"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  average_live_weight_kg: event.target.value,
                }))
              }
              step="0.01"
              type="number"
              value={draft.average_live_weight_kg}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="edit-management-sale-price">
              Preco por @
            </FieldLabel>
            <CurrencyInput
              id="edit-management-sale-price"
              onChange={(value) =>
                setDraft((current) => ({ ...current, price_per_arroba: value }))
              }
              required
              value={draft.price_per_arroba}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="edit-management-sale-discount">
              Desconto por desclassificacao
            </FieldLabel>
            <CurrencyInput
              id="edit-management-sale-discount"
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  disclassification_discount: value,
                }))
              }
              value={draft.disclassification_discount}
            />
          </Field>
        </div>
      </FieldGroup>
      <DialogFooter>
        <DialogClose disabled={isPending}>Cancelar</DialogClose>
        <Button disabled={isPending} type="submit">
          {isPending ? (
            <LoaderCircleIcon data-icon="inline-start" />
          ) : (
            <PencilIcon data-icon="inline-start" />
          )}
          Salvar alteracoes
        </Button>
      </DialogFooter>
    </form>
  )
}

function actionTitle(action: ActionDialog): string {
  if (action === "animalChoice") return "Cadastrar animal"
  if (action === "animal") return "Cadastrar animal unico"
  if (action === "lot") return "Cadastrar lote"
  if (action === "loss") return "Registrar baixa"
  if (action === "expense") return "Lancar despesa"
  if (action === "sale") return "Registrar venda"
  return "Acao gerencial"
}

function AnimalForm({
  breeds,
  farms,
  lots,
  onBack,
  onCreated,
  selectedLot,
}: {
  breeds: AnimalBreed[]
  farms: Farm[]
  lots: AnimalLot[]
  onBack?: () => void
  onCreated: (animal: Animal) => void
  selectedLot: AnimalLot | null
}) {
  const [draft, setDraft] = useState({
    age_range: selectedLot?.age_range ?? "13_24",
    breed_id: selectedLot?.breed_id ?? noBreedValue,
    dia: "",
    entry_date: currentDateKey(),
    entry_type: selectedLot?.entry_type ?? "compra",
    farm_id: selectedLot?.farm_id ?? farms[0]?.id ?? noFarmValue,
    gta: "",
    health_status: selectedLot?.health_status ?? "saudavel",
    invoice_number: "",
    lot_id: selectedLot?.id ?? noLotValue,
    price_per_kg: selectedLot ? String(selectedLot.price_per_kg) : "",
    species: selectedLot?.species ?? "bovino",
    tag: "",
    weight_kg: selectedLot ? String(selectedLot.entry_weight_kg) : "",
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const breedItems = [
    { label: "Selecione uma raca", value: noBreedValue },
    ...breeds
      .filter((breed) => breed.species === draft.species)
      .map((breed) => ({ label: breed.name, value: breed.id })),
  ]
  const farmItems = [
    { label: "Sem fazenda", value: noFarmValue },
    ...farms.map((farm) => ({ label: farm.name, value: farm.id })),
  ]
  const lotItems = [
    { label: "Animal avulso", value: noLotValue },
    ...lots.map((lot) => ({ label: lot.name, value: lot.id })),
  ]

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (draft.breed_id === noBreedValue) {
      setError("Selecione uma raca.")
      return
    }

    setIsPending(true)
    try {
      const response = await fetch("/api/animals", {
        body: JSON.stringify({
          ...draft,
          breed_id: draft.breed_id,
          farm_id: draft.farm_id === noFarmValue ? null : draft.farm_id,
          gta: draft.gta || null,
          invoice_number: draft.invoice_number || null,
          lot_id: draft.lot_id === noLotValue ? null : draft.lot_id,
          price_per_kg: Number(draft.price_per_kg),
          weight_kg: Number(draft.weight_kg),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Nao foi possivel cadastrar o animal."))
        return
      }

      const parsed = animalResponseSchema.safeParse(body)
      if (!parsed.success) {
        setError("A API retornou um animal em formato inesperado.")
        return
      }

      toast.success("Animal cadastrado com sucesso.")
      onCreated(parsed.data.animal)
    } catch {
      setError("Nao foi possivel conectar a API de animais.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro no cadastro</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="management-animal-dia">DIA</FieldLabel>
            <Input
              id="management-animal-dia"
              onChange={(event) =>
                setDraft((current) => ({ ...current, dia: event.target.value }))
              }
              value={draft.dia}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="management-animal-tag">Identificacao</FieldLabel>
            <Input
              id="management-animal-tag"
              onChange={(event) =>
                setDraft((current) => ({ ...current, tag: event.target.value }))
              }
              required
              value={draft.tag}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={farmItems}
            label="Fazenda"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, farm_id: value }))
            }
            value={draft.farm_id}
          />
          <SelectField
            items={lotItems}
            label="Lote vinculado"
            onValueChange={(value) => {
              const nextLot = lots.find((lot) => lot.id === value)
              setDraft((current) => ({
                ...current,
                age_range: nextLot?.age_range ?? current.age_range,
                breed_id: nextLot?.breed_id ?? current.breed_id,
                entry_type: nextLot?.entry_type ?? current.entry_type,
                farm_id: nextLot?.farm_id ?? current.farm_id,
                health_status: nextLot?.health_status ?? current.health_status,
                lot_id: value,
                price_per_kg: nextLot ? String(nextLot.price_per_kg) : current.price_per_kg,
                species: nextLot?.species ?? current.species,
                weight_kg: nextLot ? String(nextLot.entry_weight_kg) : current.weight_kg,
              }))
            }}
            value={draft.lot_id}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={optionItems(animalSpecies, animalSpeciesLabels)}
            label="Especie"
            onValueChange={(value) =>
              setDraft((current) => ({
                ...current,
                breed_id: noBreedValue,
                species: value,
              }))
            }
            value={draft.species}
          />
          <SelectField
            items={breedItems}
            label="Raca"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, breed_id: value }))
            }
            value={draft.breed_id}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={optionItems(animalLotEntryTypes, animalLotEntryTypeLabels)}
            label="Tipo de entrada"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, entry_type: value }))
            }
            value={draft.entry_type}
          />
          <Field>
            <FieldLabel htmlFor="management-animal-entry-date">Data de entrada</FieldLabel>
            <Input
              id="management-animal-entry-date"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  entry_date: event.target.value,
                }))
              }
              required
              type="date"
              value={draft.entry_date}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={optionItems(animalLotAgeRanges, animalLotAgeRangeLabels)}
            label="Idade em meses"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, age_range: value }))
            }
            value={draft.age_range}
          />
          <SelectField
            items={optionItems(animalHealthStatuses, animalHealthStatusLabels)}
            label="Status de saude"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, health_status: value }))
            }
            value={draft.health_status}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="management-animal-weight">Peso de entrada em kg</FieldLabel>
            <Input
              id="management-animal-weight"
              min="0.01"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  weight_kg: event.target.value,
                }))
              }
              required
              step="0.01"
              type="number"
              value={draft.weight_kg}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="management-animal-price">Preco por kg vivo</FieldLabel>
            <CurrencyInput
              id="management-animal-price"
              onChange={(value) =>
                setDraft((current) => ({ ...current, price_per_kg: value }))
              }
              required
              value={draft.price_per_kg}
            />
          </Field>
        </div>
      </FieldGroup>
      <DialogFooter>
        {onBack && (
          <Button
            className="sm:mr-auto"
            disabled={isPending}
            onClick={onBack}
            type="button"
            variant="ghost"
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Voltar
          </Button>
        )}
        <DialogClose disabled={isPending}>Cancelar</DialogClose>
        <Button disabled={isPending} type="submit">
          {isPending ? <LoaderCircleIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
          Cadastrar animal
        </Button>
      </DialogFooter>
    </form>
  )
}

function LotForm({
  breeds,
  farms,
  onBack,
  onCreated,
  selectedFarmId,
}: {
  breeds: AnimalBreed[]
  farms: Farm[]
  onBack?: () => void
  onCreated: (payload: { animals: Animal[]; lot: AnimalLot }) => void
  selectedFarmId: string | null
}) {
  const [draft, setDraft] = useState({
    age_range: "13_24" as AnimalLotAgeRange,
    breed_id: noBreedValue,
    entry_date: currentDateKey(),
    entry_type: "compra" as AnimalLotEntryType,
    entry_weight_kg: "",
    farm_id: selectedFarmId ?? farms[0]?.id ?? noFarmValue,
    gta: "",
    health_status: "saudavel" as AnimalHealthStatus,
    invoice_number: "",
    name: "",
    price_per_kg: "",
    quantity: "",
    sex: "misto" as AnimalLotSex,
    species: "bovino" as AnimalSpecies,
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const breedItems = [
    { label: "Selecione uma raca", value: noBreedValue },
    ...breeds
      .filter((breed) => breed.species === draft.species)
      .map((breed) => ({ label: breed.name, value: breed.id })),
  ]
  const farmItems = [
    { label: "Sem fazenda", value: noFarmValue },
    ...farms.map((farm) => ({ label: farm.name, value: farm.id })),
  ]
  const initialCost =
    Number(draft.quantity || 0) *
    Number(draft.entry_weight_kg || 0) *
    Number(draft.price_per_kg || 0)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (draft.breed_id === noBreedValue) {
      setError("Selecione uma raca.")
      return
    }

    setIsPending(true)
    try {
      const response = await fetch("/api/animal-lots", {
        body: JSON.stringify({
          ...draft,
          entry_weight_kg: Number(draft.entry_weight_kg),
          farm_id: draft.farm_id === noFarmValue ? null : draft.farm_id,
          gta: draft.gta || null,
          invoice_number: draft.invoice_number || null,
          price_per_kg: Number(draft.price_per_kg),
          quantity: Number(draft.quantity),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Nao foi possivel cadastrar o lote."))
        return
      }

      const parsed = animalLotCreateResponseSchema.safeParse(body)
      if (!parsed.success) {
        setError("A API retornou um lote em formato inesperado.")
        return
      }

      toast.success("Lote cadastrado com sucesso.")
      onCreated({
        animals: parsed.data.animals ?? [],
        lot: parsed.data.lot,
      })
    } catch {
      setError("Nao foi possivel conectar a API de lotes.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro no cadastro</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="management-lot-name">Identificacao do lote</FieldLabel>
          <Input
            id="management-lot-name"
            onChange={(event) =>
              setDraft((current) => ({ ...current, name: event.target.value }))
            }
            required
            value={draft.name}
          />
        </Field>
        <SelectField
          items={farmItems}
          label="Fazenda"
          onValueChange={(value) =>
            setDraft((current) => ({ ...current, farm_id: value }))
          }
          value={draft.farm_id}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={optionItems(animalSpecies, animalSpeciesLabels)}
            label="Especie"
            onValueChange={(value) =>
              setDraft((current) => ({
                ...current,
                breed_id: noBreedValue,
                species: value,
              }))
            }
            value={draft.species}
          />
          <SelectField
            items={breedItems}
            label="Raca"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, breed_id: value }))
            }
            value={draft.breed_id}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={optionItems(animalLotSexes, animalLotSexLabels)}
            label="Sexo do lote"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, sex: value }))
            }
            value={draft.sex}
          />
          <Field>
            <FieldLabel htmlFor="management-lot-quantity">Quantidade</FieldLabel>
            <Input
              id="management-lot-quantity"
              min="1"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  quantity: event.target.value,
                }))
              }
              required
              step="1"
              type="number"
              value={draft.quantity}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={optionItems(animalLotEntryTypes, animalLotEntryTypeLabels)}
            label="Tipo de entrada"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, entry_type: value }))
            }
            value={draft.entry_type}
          />
          <SelectField
            items={optionItems(animalLotAgeRanges, animalLotAgeRangeLabels)}
            label="Idade em meses"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, age_range: value }))
            }
            value={draft.age_range}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="management-lot-entry-date">Data de entrada</FieldLabel>
            <Input
              id="management-lot-entry-date"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  entry_date: event.target.value,
                }))
              }
              required
              type="date"
              value={draft.entry_date}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="management-lot-weight">Peso medio em kg</FieldLabel>
            <Input
              id="management-lot-weight"
              min="0.01"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  entry_weight_kg: event.target.value,
                }))
              }
              required
              step="0.01"
              type="number"
              value={draft.entry_weight_kg}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="management-lot-price">Preco por kg vivo</FieldLabel>
            <CurrencyInput
              id="management-lot-price"
              onChange={(value) =>
                setDraft((current) => ({ ...current, price_per_kg: value }))
              }
              required
              value={draft.price_per_kg}
            />
          </Field>
          <SelectField
            items={optionItems(animalHealthStatuses, animalHealthStatusLabels)}
            label="Status de saude"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, health_status: value }))
            }
            value={draft.health_status}
          />
        </div>
      </FieldGroup>
      <div className="text-sm text-muted-foreground">
        Custo inicial estimado: {formatCurrency(initialCost)}
      </div>
      <DialogFooter>
        {onBack && (
          <Button
            className="sm:mr-auto"
            disabled={isPending}
            onClick={onBack}
            type="button"
            variant="ghost"
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Voltar
          </Button>
        )}
        <DialogClose disabled={isPending}>Cancelar</DialogClose>
        <Button disabled={isPending} type="submit">
          {isPending ? <LoaderCircleIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
          Cadastrar lote
        </Button>
      </DialogFooter>
    </form>
  )
}

function LossForm({
  animals,
  lots,
  onAnimalLossCreated,
  onLotLossCreated,
  selectedLot,
}: {
  animals: Animal[]
  lots: AnimalLot[]
  onAnimalLossCreated: (payload: {
    animal: Animal | null | undefined
    loss: AnimalLoss
    lot?: AnimalLot | null | undefined
  }) => void
  onLotLossCreated: (payload: { loss: AnimalLotLoss; lot: AnimalLot }) => void
  selectedLot: AnimalLot | null
}) {
  const [target, setTarget] = useState<"animal" | "lot">(
    selectedLot ? "lot" : "animal"
  )
  const [draft, setDraft] = useState({
    animal_id: noAnimalValue,
    loss_type: "morte" as AnimalLossType,
    lot_id: selectedLot?.id ?? lots[0]?.id ?? noLotValue,
    occurred_on: currentDateKey(),
    quantity: "1",
    reason: "",
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const activeAnimals = animals.filter((animal) => animal.is_active)
  const scopedAnimals =
    selectedLot && target === "animal"
      ? activeAnimals.filter((animal) => animal.lot_id === selectedLot.id)
      : activeAnimals
  const animalItems = [
    { label: "Selecione um animal", value: noAnimalValue },
    ...scopedAnimals.map((animal) => ({
      label: `${displayAnimal(animal)} - ${animal.tag}`,
      value: animal.id,
    })),
  ]
  const lotItems = [
    { label: "Selecione um lote", value: noLotValue },
    ...lots
      .filter((lot) => lot.quantity > 0)
      .map((lot) => ({ label: lot.name, value: lot.id })),
  ]

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (target === "animal" && draft.animal_id === noAnimalValue) {
      setError("Selecione um animal.")
      return
    }

    if (target === "lot" && draft.lot_id === noLotValue) {
      setError("Selecione um lote.")
      return
    }

    setIsPending(true)
    try {
      const endpoint =
        target === "animal"
          ? `/api/animals/${draft.animal_id}/losses`
          : `/api/animal-lots/${draft.lot_id}/losses`
      const response = await fetch(endpoint, {
        body: JSON.stringify({
          loss_type: draft.loss_type,
          occurred_on: draft.occurred_on,
          quantity: Number(draft.quantity),
          reason: draft.reason,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Nao foi possivel registrar a baixa."))
        return
      }

      if (target === "animal") {
        const parsed = animalLossResponseSchema.safeParse(body)
        if (!parsed.success) {
          setError("A API retornou uma baixa em formato inesperado.")
          return
        }
        toast.success("Baixa registrada com sucesso.")
        onAnimalLossCreated(parsed.data)
        return
      }

      const parsed = animalLotLossResponseSchema.safeParse(body)
      if (!parsed.success) {
        setError("A API retornou uma baixa em formato inesperado.")
        return
      }
      toast.success("Baixa registrada com sucesso.")
      onLotLossCreated(parsed.data)
    } catch {
      setError("Nao foi possivel conectar a API de baixas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro na baixa</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex gap-2">
        <Button
          onClick={() => setTarget("animal")}
          type="button"
          variant={target === "animal" ? "default" : "outline"}
        >
          <BeefIcon data-icon="inline-start" />
          Por animal
        </Button>
        <Button
          onClick={() => setTarget("lot")}
          type="button"
          variant={target === "lot" ? "default" : "outline"}
        >
          <LayersIcon data-icon="inline-start" />
          Por lote
        </Button>
      </div>
      <FieldGroup>
        {target === "animal" ? (
          <SelectField
            items={animalItems}
            label="Animal"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, animal_id: value }))
            }
            value={draft.animal_id}
          />
        ) : (
          <>
            <SelectField
              items={lotItems}
              label="Lote"
              onValueChange={(value) =>
                setDraft((current) => ({ ...current, lot_id: value }))
              }
              value={draft.lot_id}
            />
            <Field>
              <FieldLabel htmlFor="management-loss-quantity">Quantidade</FieldLabel>
              <Input
                id="management-loss-quantity"
                min="1"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    quantity: event.target.value,
                  }))
                }
                required
                step="1"
                type="number"
                value={draft.quantity}
              />
            </Field>
          </>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            items={optionItems(animalLossTypes, animalLossTypeLabels)}
            label="Tipo de baixa"
            onValueChange={(value) =>
              setDraft((current) => ({ ...current, loss_type: value }))
            }
            value={draft.loss_type}
          />
          <Field>
            <FieldLabel htmlFor="management-loss-date">Data</FieldLabel>
            <Input
              id="management-loss-date"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  occurred_on: event.target.value,
                }))
              }
              required
              type="date"
              value={draft.occurred_on}
            />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="management-loss-reason">Motivo</FieldLabel>
          <Textarea
            id="management-loss-reason"
            onChange={(event) =>
              setDraft((current) => ({ ...current, reason: event.target.value }))
            }
            required
            value={draft.reason}
          />
        </Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose disabled={isPending}>Cancelar</DialogClose>
        <Button disabled={isPending} type="submit">
          {isPending ? <LoaderCircleIcon data-icon="inline-start" /> : <SkullIcon data-icon="inline-start" />}
          Registrar baixa
        </Button>
      </DialogFooter>
    </form>
  )
}

function ExpenseForm({
  lots,
  onCreated,
  selectedLot,
}: {
  lots: AnimalLot[]
  onCreated: (payload: { allocations: ExpenseAllocation[]; expense: Expense }) => void
  selectedLot: AnimalLot | null
}) {
  const [draft, setDraft] = useState({
    allocation_method: "cabecas" as ExpenseAllocationMethod,
    amount: "",
    description: "",
    expense_date: currentDateKey(),
    lot_ids: selectedLot?.quantity ? [selectedLot.id] : [],
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const selectedBasis = lots
    .filter((lot) => draft.lot_ids.includes(lot.id))
    .reduce(
      (total, lot) =>
        total +
        (draft.allocation_method === "cabecas"
          ? lot.quantity
          : lot.quantity * lot.entry_weight_kg),
      0
    )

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

    if (!draft.lot_ids.length) {
      setError("Selecione ao menos um lote para rateio.")
      return
    }

    setIsPending(true)
    try {
      const response = await fetch("/api/expenses", {
        body: JSON.stringify({
          ...draft,
          amount: Number(draft.amount),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Nao foi possivel salvar a despesa."))
        return
      }

      const parsed = expenseResponseSchema.safeParse(body)
      if (!parsed.success) {
        setError("A API retornou uma despesa em formato inesperado.")
        return
      }

      toast.success("Despesa lancada e rateada com sucesso.")
      onCreated(parsed.data)
    } catch {
      setError("Nao foi possivel conectar a API de despesas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro no rateio</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="management-expense-description">Descricao</FieldLabel>
          <Input
            id="management-expense-description"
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
            <FieldLabel htmlFor="management-expense-date">Data</FieldLabel>
            <Input
              id="management-expense-date"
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
            <FieldLabel htmlFor="management-expense-amount">Valor total</FieldLabel>
            <CurrencyInput
              id="management-expense-amount"
              onChange={(value) =>
                setDraft((current) => ({ ...current, amount: value }))
              }
              required
              value={draft.amount}
            />
          </Field>
        </div>
        <SelectField
          items={optionItems(expenseAllocationMethods, expenseAllocationMethodLabels)}
          label="Rateio proporcional"
          onValueChange={(value) =>
            setDraft((current) => ({ ...current, allocation_method: value }))
          }
          value={draft.allocation_method}
        />
        <Field>
          <FieldLabel>Lotes selecionados</FieldLabel>
          <div className="flex max-h-64 flex-col gap-2 overflow-y-auto rounded-lg border p-2">
            {lots.length ? (
              lots.map((lot) => (
                <label
                  className="flex items-start gap-3 rounded-md p-2 hover:bg-muted/50"
                  key={lot.id}
                >
                  <Checkbox
                    checked={draft.lot_ids.includes(lot.id)}
                    onCheckedChange={(checked) => toggleLot(lot.id, checked)}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-medium">{lot.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatNumber(lot.quantity)} cabecas /{" "}
                      {formatNumber(lot.quantity * lot.entry_weight_kg)} kg
                    </span>
                  </span>
                </label>
              ))
            ) : (
              <div className="p-3 text-sm text-muted-foreground">
                Nenhum lote com saldo disponivel.
              </div>
            )}
          </div>
        </Field>
      </FieldGroup>
      <div className="text-sm text-muted-foreground">
        Base de rateio: {formatNumber(selectedBasis)}
      </div>
      <DialogFooter>
        <DialogClose disabled={isPending}>Cancelar</DialogClose>
        <Button disabled={isPending || !lots.length} type="submit">
          {isPending ? <LoaderCircleIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
          Lancar despesa
        </Button>
      </DialogFooter>
    </form>
  )
}

function SaleForm({
  allocations,
  lots,
  onCreated,
  selectedLot,
}: {
  allocations: ExpenseAllocation[]
  lots: AnimalLot[]
  onCreated: (payload: { lot: AnimalLot; sale: LotSale }) => void
  selectedLot: AnimalLot | null
}) {
  const [draft, setDraft] = useState({
    average_live_weight_kg: "",
    average_weight_kg: selectedLot ? String(selectedLot.entry_weight_kg) : "",
    buyer_name: "",
    disclassification_discount: "",
    lot_id: selectedLot?.id ?? lots[0]?.id ?? noLotValue,
    price_per_arroba: "",
    quantity_sold: selectedLot ? String(selectedLot.quantity) : "",
    sale_date: currentDateKey(),
  })
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const lot = lots.find((candidate) => candidate.id === draft.lot_id) ?? null
  const allocatedExpenses = lot
    ? allocations
        .filter((allocation) => allocation.lot_id === lot.id)
        .reduce((total, allocation) => total + allocation.allocated_amount, 0)
    : 0
  const totalCost = lot ? lot.initial_cost + allocatedExpenses : 0
  const quantitySold = Number(draft.quantity_sold || 0)
  const averageWeightKg = Number(draft.average_weight_kg || 0)
  const pricePerArroba = Number(draft.price_per_arroba || 0)
  const discount = Number(draft.disclassification_discount || 0)
  const breakEven =
    lot && quantitySold > 0 && averageWeightKg > 0
      ? calculateBreakEvenPricePerArroba({
          averageWeightKg,
          disclassificationDiscount: discount,
          quantitySold,
          totalCost:
            (totalCost / Math.max(1, lot.initial_quantity)) * quantitySold,
        })
      : null
  const grossRevenue = (quantitySold * averageWeightKg * pricePerArroba) / 15
  const netRevenue = grossRevenue * (1 - 0.0163) - discount

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!lot) {
      setError("Selecione um lote.")
      return
    }

    if (quantitySold <= 0 || quantitySold > lot.quantity) {
      setError(`Informe uma quantidade entre 1 e ${formatNumber(lot.quantity)}.`)
      return
    }

    setIsPending(true)
    try {
      const response = await fetch("/api/lot-sales", {
        body: JSON.stringify({
          average_live_weight_kg: draft.average_live_weight_kg
            ? Number(draft.average_live_weight_kg)
            : null,
          average_weight_kg: averageWeightKg,
          buyer_name: draft.buyer_name,
          disclassification_discount: discount,
          lot_id: draft.lot_id,
          price_per_arroba: pricePerArroba,
          quantity_sold: quantitySold,
          sale_date: draft.sale_date,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        setError(apiErrorMessage(body, "Nao foi possivel registrar a venda."))
        return
      }

      const parsed = lotSaleMutationResponseSchema.safeParse(body)
      if (!parsed.success) {
        setError("A API retornou uma venda em formato inesperado.")
        return
      }

      toast.success("Venda registrada com sucesso.")
      onCreated(parsed.data)
    } catch {
      setError("Nao foi possivel conectar a API de vendas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro na venda</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <SelectField
          items={[
            { label: "Selecione um lote", value: noLotValue },
            ...lots.map((item) => ({ label: item.name, value: item.id })),
          ]}
          label="Lote vendido"
          onValueChange={(value) => {
            const nextLot = lots.find((item) => item.id === value)
            setDraft((current) => ({
              ...current,
              average_weight_kg: nextLot
                ? String(nextLot.entry_weight_kg)
                : current.average_weight_kg,
              lot_id: value,
              quantity_sold: nextLot ? String(nextLot.quantity) : "",
            }))
          }}
          value={draft.lot_id}
        />
        <Field>
          <FieldLabel htmlFor="management-sale-quantity">Quantidade vendida</FieldLabel>
          <Input
            disabled={!lot}
            id="management-sale-quantity"
            max={lot?.quantity ?? undefined}
            min="1"
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                quantity_sold: event.target.value,
              }))
            }
            required
            step="1"
            type="number"
            value={draft.quantity_sold}
          />
          <FieldDescription>
            Saldo disponivel: {formatNumber(lot?.quantity ?? 0)} cabecas.
          </FieldDescription>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="management-sale-date">Data da venda</FieldLabel>
            <Input
              id="management-sale-date"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  sale_date: event.target.value,
                }))
              }
              required
              type="date"
              value={draft.sale_date}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="management-sale-buyer">Comprador</FieldLabel>
            <Input
              id="management-sale-buyer"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  buyer_name: event.target.value,
                }))
              }
              required
              value={draft.buyer_name}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="management-sale-dead-weight">Peso morto medio</FieldLabel>
            <Input
              id="management-sale-dead-weight"
              min="0.01"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  average_weight_kg: event.target.value,
                }))
              }
              required
              step="0.01"
              type="number"
              value={draft.average_weight_kg}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="management-sale-live-weight">Peso vivo medio</FieldLabel>
            <Input
              id="management-sale-live-weight"
              min="0.01"
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  average_live_weight_kg: event.target.value,
                }))
              }
              step="0.01"
              type="number"
              value={draft.average_live_weight_kg}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="management-sale-price">Preco da arroba</FieldLabel>
            <CurrencyInput
              id="management-sale-price"
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  price_per_arroba: value,
                }))
              }
              required
              value={draft.price_per_arroba}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="management-sale-discount">Desconto</FieldLabel>
            <CurrencyInput
              id="management-sale-discount"
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  disclassification_discount: value,
                }))
              }
              value={draft.disclassification_discount}
            />
          </Field>
        </div>
      </FieldGroup>
      <div className="grid gap-2 rounded-lg bg-muted/40 p-3 text-sm">
        <SummaryLine
          label="Preco minimo"
          value={breakEven === null ? "Sem calculo" : `${formatCurrency(breakEven)} / @`}
        />
        <SummaryLine label="Receita bruta" value={formatCurrency(grossRevenue)} />
        <SummaryLine label="Liquido previsto" value={formatCurrency(netRevenue)} />
        <SummaryLine
          label="Saldo apos venda"
          value={formatNumber(Math.max(0, (lot?.quantity ?? 0) - quantitySold))}
        />
      </div>
      <DialogFooter>
        <DialogClose disabled={isPending}>Cancelar</DialogClose>
        <Button disabled={isPending || !lots.length} type="submit">
          {isPending ? <LoaderCircleIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
          Registrar venda
        </Button>
      </DialogFooter>
    </form>
  )
}
