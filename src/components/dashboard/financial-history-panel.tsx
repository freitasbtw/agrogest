"use client"

import { useMemo, useState } from "react"
import {
  CalendarIcon,
  ChevronDownIcon,
  LayersIcon,
  MapPinnedIcon,
} from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  XAxis,
  YAxis,
} from "recharts"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { addMonths, formatMonthKey } from "@/lib/data/financial-history"
import type {
  FinancialHistoryPoint,
  FinancialTransaction,
  FinancialTransactionType,
} from "@/lib/data/agro"
import type { AnimalLot, Farm } from "@/lib/supabase/database.types"
import { cn } from "@/lib/utils"

type FinancialHistoryPanelProps = {
  farms: Farm[]
  history: FinancialHistoryPoint[]
  lots: AnimalLot[]
  timeline: FinancialTransaction[]
}

const chartConfig = {
  cost: { color: "#ff6f1e", label: "Custos" },
  loss: { color: "oklch(0.577 0.245 27.325)", label: "Perdas" },
  revenue: { color: "#00bf63", label: "Receita" },
} satisfies ChartConfig

const typeColor: Record<FinancialTransactionType, string> = {
  cost: "var(--color-cost)",
  loss: "var(--color-loss)",
  revenue: "var(--color-revenue)",
}

const typeLabel: Record<FinancialTransactionType, string> = {
  cost: "Custo",
  loss: "Perda",
  revenue: "Receita",
}

const legendItems: FinancialTransactionType[] = ["revenue", "cost", "loss"]

type TransactionDatum = FinancialTransaction & {
  dateLabel: string
  fullDate: string
}

function formatDayMonth(date: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(`${date}T00:00:00`))
}

function formatFullDate(date: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`))
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function formatCompactCurrency(value: number): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? "-" : ""

  if (abs >= 1_000_000) {
    return `${sign}R$ ${(abs / 1_000_000).toLocaleString("pt-BR", {
      maximumFractionDigits: 1,
    })} mi`
  }

  if (abs >= 1_000) {
    return `${sign}R$ ${(abs / 1_000).toLocaleString("pt-BR", {
      maximumFractionDigits: 0,
    })} mil`
  }

  return formatCurrency(value)
}

function signedCurrency(value: number, isNegativeLine: boolean): string {
  if (value === 0) return formatCurrency(0)
  if (isNegativeLine) return `-${formatCurrency(value)}`
  return formatCurrency(value)
}

function TransactionTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ payload?: TransactionDatum }>
}) {
  if (!active || !payload?.length) {
    return null
  }

  const transaction = payload[0]?.payload

  if (!transaction) {
    return null
  }

  return (
    <div className="min-w-52 rounded-lg border border-border/50 bg-background px-3 py-2 text-xs shadow-xl">
      <div className="font-semibold text-foreground">{transaction.title}</div>
      <div className="mt-0.5 text-muted-foreground">{transaction.fullDate}</div>
      <div className="mt-2 flex items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <span
            className="size-2.5 shrink-0 rounded-[2px]"
            style={{ backgroundColor: typeColor[transaction.type] }}
          />
          <span className="text-muted-foreground">
            {typeLabel[transaction.type]}
          </span>
        </div>
        <span
          className="font-mono font-medium tabular-nums"
          style={{ color: typeColor[transaction.type] }}
        >
          {formatCurrency(transaction.amount)}
        </span>
      </div>
    </div>
  )
}

function HistoryView({ farms, lots, timeline }: FinancialHistoryPanelProps) {
  const [selectedFarmId, setSelectedFarmId] = useState("all")
  const [selectedLotId, setSelectedLotId] = useState("all")
  const [period, setPeriod] = useState("6")

  const periodItems = [
    { label: "6 meses", value: "6" },
    { label: "12 meses", value: "12" },
    { label: "Todo histórico", value: "all" },
  ]
  const availableLots =
    selectedFarmId === "all"
      ? lots
      : lots.filter((lot) => lot.farm_id === selectedFarmId)
  const periodMonths = Number(period)
  const referenceMonth = formatMonthKey(new Date())
  const firstMonth =
    period !== "all" && Number.isFinite(periodMonths) && periodMonths > 0
      ? addMonths(referenceMonth, -(periodMonths - 1))
      : null
  const transactions: TransactionDatum[] = timeline
    .filter((transaction) => {
      if (selectedFarmId !== "all" && transaction.farmId !== selectedFarmId) {
        return false
      }

      if (selectedLotId !== "all" && transaction.lotId !== selectedLotId) {
        return false
      }

      const month = transaction.date.slice(0, 7)

      if (firstMonth && (month < firstMonth || month > referenceMonth)) {
        return false
      }

      return true
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((transaction) => ({
      ...transaction,
      dateLabel: formatDayMonth(transaction.date),
      fullDate: formatFullDate(transaction.date),
    }))

  function updateFarm(value: string) {
    setSelectedFarmId(value)
    setSelectedLotId("all")
  }

  const pillTriggerClass =
    "h-9 min-w-0 gap-2 rounded-lg border-border bg-card px-3 text-sm font-medium text-foreground/80 shadow-sm transition-colors hover:bg-muted/40"

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle>Série histórica</CardTitle>
          <CardDescription>
            Cada barra é uma transação, em ordem cronológica.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            items={periodItems}
            onValueChange={(value) => { if (value !== null) setPeriod(value) }}
            value={period}
          >
            <SelectTrigger className={pillTriggerClass} aria-label="Período">
              <CalendarIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <SelectValue className="truncate" />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectGroup>
                {periodItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            items={[
              { label: "Todas fazendas", value: "all" },
              ...farms.map((f) => ({ label: f.name, value: f.id })),
            ]}
            onValueChange={(value) => { if (value !== null) updateFarm(value) }}
            value={selectedFarmId}
          >
            <SelectTrigger className={pillTriggerClass} aria-label="Fazenda">
              <MapPinnedIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <SelectValue className="truncate" />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectGroup>
                <SelectItem value="all">Todas fazendas</SelectItem>
                {farms.map((farm) => (
                  <SelectItem key={farm.id} value={farm.id}>
                    {farm.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            items={[
              { label: "Todos lotes", value: "all" },
              ...availableLots.map((l) => ({ label: l.name, value: l.id })),
            ]}
            onValueChange={(value) => { if (value !== null) setSelectedLotId(value) }}
            value={selectedLotId}
          >
            <SelectTrigger className={pillTriggerClass} aria-label="Lote">
              <LayersIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <SelectValue className="truncate" />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectGroup>
                <SelectItem value="all">Todos lotes</SelectItem>
                {availableLots.map((lot) => (
                  <SelectItem key={lot.id} value={lot.id}>
                    {lot.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {transactions.length ? (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              {legendItems.map((type) => (
                <span className="flex items-center gap-1.5" key={type}>
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: typeColor[type] }}
                  />
                  {typeLabel[type]}
                </span>
              ))}
            </div>
            <ChartContainer
              className="h-[320px] w-full"
              config={chartConfig}
              initialDimension={{ height: 320, width: 900 }}
            >
              <BarChart
                accessibilityLayer
                barCategoryGap="20%"
                data={transactions}
                margin={{ bottom: 0, left: 0, right: 8, top: 8 }}
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  axisLine={false}
                  dataKey="dateLabel"
                  minTickGap={24}
                  tickLine={false}
                  tickMargin={8}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickFormatter={formatCompactCurrency}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  width={64}
                />
                <ChartTooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                  content={<TransactionTooltip />}
                />
                <Bar dataKey="amount" maxBarSize={40} radius={[4, 4, 0, 0]}>
                  {transactions.map((transaction, index) => (
                    <Cell
                      fill={typeColor[transaction.type]}
                      key={`${transaction.date}-${index}`}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </>
        ) : (
          <div className="flex min-h-44 items-center justify-center rounded-lg border border-dashed bg-muted/20 text-sm text-muted-foreground">
            Sem movimentação financeira para o filtro selecionado.
          </div>
        )}
      </CardContent>
    </Card>
  )
}

type DreDimension = "year" | "lot"

type DreColumn = {
  cost: number
  id: string
  label: string
  loss: number
  result: number
  revenue: number
}

function buildDreColumns({
  dimension,
  filteredHistory,
  lotNameById,
}: {
  dimension: DreDimension
  filteredHistory: FinancialHistoryPoint[]
  lotNameById: Map<string, string>
}): DreColumn[] {
  const map = new Map<string, DreColumn>()

  for (const point of filteredHistory) {
    let id: string
    let label: string

    if (dimension === "year") {
      id = point.month.slice(0, 4)
      label = id
    } else {
      if (!point.lotId) continue
      id = point.lotId
      label = lotNameById.get(point.lotId) ?? "Lote removido"
    }

    const existing =
      map.get(id) ?? {
        cost: 0,
        id,
        label,
        loss: 0,
        result: 0,
        revenue: 0,
      }

    existing.cost += point.cost
    existing.loss += point.loss
    existing.revenue += point.revenue
    existing.result = existing.revenue - existing.cost - existing.loss
    map.set(id, existing)
  }

  return Array.from(map.values()).sort((a, b) => {
    if (dimension === "year") return a.id.localeCompare(b.id)
    return a.label.localeCompare(b.label, "pt-BR")
  })
}

type MultiSelectOption = { label: string; value: string }

function MultiSelectDropdown({
  emptyHint,
  onChange,
  options,
  placeholder,
  selectedValues,
}: {
  emptyHint: string
  onChange: (next: Set<string>) => void
  options: MultiSelectOption[]
  placeholder: string
  selectedValues: Set<string>
}) {
  const summary = (() => {
    if (options.length === 0) return emptyHint
    if (selectedValues.size === 0) return placeholder
    if (selectedValues.size === options.length) {
      return `Todos (${options.length})`
    }
    if (selectedValues.size <= 2) {
      return options
        .filter((opt) => selectedValues.has(opt.value))
        .map((opt) => opt.label)
        .join(", ")
    }
    return `${selectedValues.size} selecionados`
  })()

  function toggle(value: string, checked: boolean) {
    const next = new Set(selectedValues)

    if (checked) next.add(value)
    else next.delete(value)
    onChange(next)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={options.length === 0}
        render={
          <Button
            className="h-9 w-full justify-between font-normal"
            size="lg"
            variant="outline"
          >
            <span className="truncate">{summary}</span>
            <ChevronDownIcon className="size-4 shrink-0 opacity-60" />
          </Button>
        }
      />
      <DropdownMenuContent className="max-h-72 min-w-(--anchor-width) overflow-y-auto">
        <DropdownMenuItem
          closeOnClick={false}
          onClick={() => onChange(new Set(options.map((opt) => opt.value)))}
        >
          Selecionar todos
        </DropdownMenuItem>
        <DropdownMenuItem
          closeOnClick={false}
          onClick={() => onChange(new Set())}
        >
          Limpar
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {options.map((opt) => (
          <DropdownMenuCheckboxItem
            checked={selectedValues.has(opt.value)}
            key={opt.value}
            onCheckedChange={(checked) => toggle(opt.value, checked)}
          >
            {opt.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type DreLineKey = "revenue" | "cost" | "loss" | "result"

type DreLine = {
  className: string
  isNegative: boolean
  key: DreLineKey
  label: string
}

const dreLines: DreLine[] = [
  { className: "", isNegative: false, key: "revenue", label: "Receita" },
  { className: "text-foreground/80", isNegative: true, key: "cost", label: "(-) Custos" },
  { className: "text-foreground/80", isNegative: true, key: "loss", label: "(-) Perdas" },
  { className: "font-semibold", isNegative: false, key: "result", label: "(=) Resultado" },
]

function DreView({ farms, history, lots }: FinancialHistoryPanelProps) {
  const [dimension, setDimension] = useState<DreDimension>("year")
  const [selectedFarmId, setSelectedFarmId] = useState("all")
  const [yearSelection, setYearSelection] = useState<Set<string> | null>(null)
  const [lotSelection, setLotSelection] = useState<Set<string> | null>(null)

  const lotNameById = useMemo(
    () => new Map(lots.map((lot) => [lot.id, lot.name])),
    [lots]
  )

  const farmFilteredHistory = useMemo(
    () =>
      selectedFarmId === "all"
        ? history
        : history.filter((point) => point.farmId === selectedFarmId),
    [history, selectedFarmId]
  )

  const allColumns = useMemo(
    () =>
      buildDreColumns({
        dimension,
        filteredHistory: farmFilteredHistory,
        lotNameById,
      }),
    [dimension, farmFilteredHistory, lotNameById]
  )

  const options = useMemo<MultiSelectOption[]>(
    () => allColumns.map((col) => ({ label: col.label, value: col.id })),
    [allColumns]
  )

  const stateSelected = dimension === "year" ? yearSelection : lotSelection
  const effectiveSelected =
    stateSelected ?? new Set(options.map((opt) => opt.value))
  const shownColumns = allColumns.filter((col) =>
    effectiveSelected.has(col.id)
  )
  const total = shownColumns.reduce(
    (acc, col) => ({
      cost: acc.cost + col.cost,
      loss: acc.loss + col.loss,
      result: acc.result + col.result,
      revenue: acc.revenue + col.revenue,
    }),
    { cost: 0, loss: 0, result: 0, revenue: 0 }
  )

  function handleDimensionChange(value: string) {
    if (value === "year" || value === "lot") setDimension(value)
  }

  function handleFarmChange(value: string) {
    setSelectedFarmId(value)
    setYearSelection(null)
    setLotSelection(null)
  }

  function handleSelectionChange(next: Set<string>) {
    if (dimension === "year") setYearSelection(next)
    else setLotSelection(next)
  }

  const dimensionItems = [
    { label: "Por ano", value: "year" },
    { label: "Por lote", value: "lot" },
  ]
  const dimensionLabel = dimension === "year" ? "anos" : "lotes"

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <Select
          items={dimensionItems}
          onValueChange={(value) => { if (value !== null) handleDimensionChange(value) }}
          value={dimension}
        >
          <SelectTrigger className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {dimensionItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select
          items={[
            { label: "Todas fazendas", value: "all" },
            ...farms.map((f) => ({ label: f.name, value: f.id })),
          ]}
          onValueChange={(value) => { if (value !== null) handleFarmChange(value) }}
          value={selectedFarmId}
        >
          <SelectTrigger className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">Todas fazendas</SelectItem>
              {farms.map((farm) => (
                <SelectItem key={farm.id} value={farm.id}>
                  {farm.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <MultiSelectDropdown
          emptyHint={
            dimension === "year"
              ? "Sem anos com movimento"
              : "Sem lotes com movimento"
          }
          onChange={handleSelectionChange}
          options={options}
          placeholder={`Selecione ${dimensionLabel}`}
          selectedValues={effectiveSelected}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>DRE consolidado</CardTitle>
          <CardDescription>
            Resultado por {dimension === "year" ? "ano" : "lote"} agregando
            receita, custos e perdas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {shownColumns.length === 0 ? (
            <div className="flex min-h-44 items-center justify-center rounded-lg border bg-muted/20 text-sm text-muted-foreground">
              {options.length === 0
                ? "Sem movimentacao financeira para o filtro selecionado."
                : `Selecione ao menos um ${dimension === "year" ? "ano" : "lote"} para visualizar o DRE.`}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-40">
                    {dimension === "year" ? "Ano" : "Lote"}
                  </TableHead>
                  {shownColumns.map((col) => (
                    <TableHead className="text-right" key={col.id}>
                      {col.label}
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dreLines.map((line) => {
                  const isResult = line.key === "result"

                  return (
                    <TableRow
                      className={isResult ? "border-t-2 bg-muted/30" : ""}
                      key={line.key}
                    >
                      <TableCell className={cn("font-medium", line.className)}>
                        {line.label}
                      </TableCell>
                      {shownColumns.map((col) => {
                        const value = col[line.key]
                        const colorClass = isResult
                          ? value >= 0
                            ? "text-primary"
                            : "text-destructive"
                          : ""

                        return (
                          <TableCell
                            className={cn(
                              "text-right font-mono tabular-nums",
                              line.className,
                              colorClass
                            )}
                            key={col.id}
                          >
                            {signedCurrency(value, line.isNegative)}
                          </TableCell>
                        )
                      })}
                      <TableCell
                        className={cn(
                          "text-right font-mono font-semibold tabular-nums",
                          isResult
                            ? total.result >= 0
                              ? "text-primary"
                              : "text-destructive"
                            : ""
                        )}
                      >
                        {signedCurrency(total[line.key], line.isNegative)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function FinancialHistoryPanel({
  farms,
  history,
  lots,
  timeline,
}: FinancialHistoryPanelProps) {
  const [view, setView] = useState<"history" | "dre">("history")

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Dashboard financeiro
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            Histórico mensal consolidado por vendas, custos de compra,
            despesas rateadas e perdas.
          </p>
        </div>
        <Tabs
          onValueChange={(value) => {
            if (value === "history" || value === "dre") setView(value)
          }}
          value={view}
        >
          <TabsList>
            <TabsTrigger value="history">Histórico</TabsTrigger>
            <TabsTrigger value="dre">DRE</TabsTrigger>
          </TabsList>
          <TabsContent value="history" />
          <TabsContent value="dre" />
        </Tabs>
      </div>

      {view === "history" ? (
        <HistoryView
          farms={farms}
          history={history}
          lots={lots}
          timeline={timeline}
        />
      ) : (
        <DreView farms={farms} history={history} lots={lots} timeline={timeline} />
      )}
    </section>
  )
}
