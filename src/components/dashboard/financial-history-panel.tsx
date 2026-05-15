"use client"

import { useMemo, useState } from "react"
import { ChevronDownIcon } from "lucide-react"
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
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
import {
  aggregateFinancialHistory,
  buildFinancialHistoryChartData,
} from "@/lib/data/financial-history"
import type { FinancialHistoryPoint } from "@/lib/data/agro"
import type { AnimalLot, Farm } from "@/lib/supabase/database.types"
import { cn } from "@/lib/utils"

type FinancialHistoryPanelProps = {
  farms: Farm[]
  history: FinancialHistoryPoint[]
  lots: AnimalLot[]
}

const chartConfig = {
  cost: { color: "#ff6f1e", label: "Custos" },
  loss: { color: "oklch(0.577 0.245 27.325)", label: "Perdas" },
  result: { color: "#0c502f", label: "Resultado acumulado" },
  revenue: { color: "#00bf63", label: "Receita" },
} satisfies ChartConfig

const tooltipOrder = ["revenue", "cost", "loss", "result"] as const
const tooltipLabels: Record<(typeof tooltipOrder)[number], string> = {
  cost: "Custos",
  loss: "Perdas",
  result: "Resultado acumulado",
  revenue: "Receita",
}

type FinancialTooltipPayloadItem = {
  color?: string
  dataKey?: number | string
  payload?: { label?: string }
  value?: number | string
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function signedCurrency(value: number, isNegativeLine: boolean): string {
  if (value === 0) return formatCurrency(0)
  if (isNegativeLine) return `-${formatCurrency(value)}`
  return formatCurrency(value)
}

function FinancialHistoryTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: FinancialTooltipPayloadItem[]
}) {
  if (!active || !payload?.length) {
    return null
  }

  const payloadByKey = new Map(
    payload.map((item) => [String(item.dataKey), item])
  )
  const items = tooltipOrder
    .map((key) => {
      const item = payloadByKey.get(key)
      const value = item?.value

      if (typeof value !== "number" || (key !== "result" && value === 0)) {
        return null
      }

      return {
        color: item?.color ?? `var(--color-${key})`,
        key,
        label: tooltipLabels[key],
        value,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)

  if (items.length === 0) {
    return null
  }

  return (
    <div className="min-w-56 rounded-lg border border-border/50 bg-background px-3 py-2 text-xs shadow-xl">
      <div className="font-semibold">{payload[0]?.payload?.label}</div>
      <div className="mt-2 grid gap-1.5">
        {items.map((item) => (
          <div
            className={`flex items-center justify-between gap-6 ${
              item.key === "result" ? "mt-1.5 border-t border-border/60 pt-1.5" : ""
            }`}
            key={item.key}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-muted-foreground">
                {item.label}
              </span>
            </div>
            <span className="font-mono font-medium tabular-nums text-foreground">
              {formatCurrency(item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function HistoryView({ farms, history, lots }: FinancialHistoryPanelProps) {
  const [selectedFarmId, setSelectedFarmId] = useState("all")
  const [selectedLotId, setSelectedLotId] = useState("all")
  const [period, setPeriod] = useState("6")

  const periodItems = [
    { label: "Ultimos 6 meses", value: "6" },
    { label: "Ultimos 12 meses", value: "12" },
    { label: "Todo historico", value: "all" },
  ]
  const availableLots =
    selectedFarmId === "all"
      ? lots
      : lots.filter((lot) => lot.farm_id === selectedFarmId)
  const filteredHistory = history.filter((point) => {
    if (selectedFarmId !== "all" && point.farmId !== selectedFarmId) {
      return false
    }

    if (selectedLotId !== "all" && point.lotId !== selectedLotId) {
      return false
    }

    return true
  })
  const monthlyData = aggregateFinancialHistory({
    history: filteredHistory,
    period,
  })
  const totals = monthlyData.reduce(
    (total, month) => ({
      cost: total.cost + month.cost,
      loss: total.loss + month.loss,
      result: total.result + month.result,
      revenue: total.revenue + month.revenue,
    }),
    { cost: 0, loss: 0, result: 0, revenue: 0 }
  )
  const chartData = buildFinancialHistoryChartData(monthlyData)

  function updateFarm(value: string) {
    setSelectedFarmId(value)
    setSelectedLotId("all")
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <Select
          items={periodItems}
          onValueChange={(value) => { if (value !== null) setPeriod(value) }}
          value={period}
        >
          <SelectTrigger className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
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
        <Select
          items={[
            { label: "Todos lotes", value: "all" },
            ...availableLots.map((l) => ({ label: l.name, value: l.id })),
          ]}
          onValueChange={(value) => { if (value !== null) setSelectedLotId(value) }}
          value={selectedLotId}
        >
          <SelectTrigger className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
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

      <div className="grid gap-3 md:grid-cols-4">
        <Card className="border-l-[3px] border-l-primary">
          <CardHeader>
            <CardDescription>Receita</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.revenue)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-l-[3px] border-l-accent">
          <CardHeader>
            <CardDescription>Custos</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.cost)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-l-[3px] border-l-destructive">
          <CardHeader>
            <CardDescription>Perdas</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.loss)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className={`border-l-[3px] ${totals.result >= 0 ? "border-l-primary" : "border-l-destructive"}`}>
          <CardHeader>
            <CardDescription>Resultado</CardDescription>
            <CardTitle className={`text-xl tabular-nums ${totals.result >= 0 ? "text-primary" : "text-destructive"}`}>
              {formatCurrency(totals.result)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Serie historica mensal</CardTitle>
          <CardDescription>
            Apenas meses com movimento aparecem na serie.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {monthlyData.length ? (
            <ChartContainer
              className="h-[320px] w-full"
              config={chartConfig}
              initialDimension={{ height: 320, width: 900 }}
            >
              <ComposedChart accessibilityLayer data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  axisLine={false}
                  dataKey="label"
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  axisLine={false}
                  tickFormatter={formatCurrency}
                  tickLine={false}
                  width={88}
                />
                <ChartTooltip content={<FinancialHistoryTooltip />} />
                <Legend />
                <ReferenceLine
                  ifOverflow="extendDomain"
                  stroke="var(--foreground)"
                  strokeOpacity={0.7}
                  strokeWidth={1.5}
                  y={0}
                />
                <Bar
                  dataKey="revenue"
                  fill="var(--color-revenue)"
                  name="Receita"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="cost"
                  fill="var(--color-cost)"
                  name="Custos"
                  radius={[0, 0, 4, 4]}
                />
                <Bar
                  dataKey="loss"
                  fill="var(--color-loss)"
                  name="Perdas"
                  radius={[0, 0, 4, 4]}
                />
                <Line
                  dataKey="result"
                  name="Resultado acumulado"
                  stroke="var(--color-result)"
                  strokeWidth={2}
                  type="monotone"
                />
              </ComposedChart>
            </ChartContainer>
          ) : (
            <div className="flex min-h-44 items-center justify-center rounded-lg border bg-muted/20 text-sm text-muted-foreground">
              Sem movimentacao financeira para o filtro selecionado.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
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
            Historico mensal consolidado por vendas, custos de compra,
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
            <TabsTrigger value="history">Historico</TabsTrigger>
            <TabsTrigger value="dre">DRE</TabsTrigger>
          </TabsList>
          <TabsContent value="history" />
          <TabsContent value="dre" />
        </Tabs>
      </div>

      {view === "history" ? (
        <HistoryView farms={farms} history={history} lots={lots} />
      ) : (
        <DreView farms={farms} history={history} lots={lots} />
      )}
    </section>
  )
}
