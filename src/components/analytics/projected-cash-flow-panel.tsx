"use client"

import { useState } from "react"
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  XAxis,
  YAxis,
} from "recharts"

import {
  GmdTargetField,
  useGmdProjectionTarget,
} from "@/components/analytics/gmd-target-field"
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
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  buildProjectedCashFlow,
  type ProjectedCashFlowLotInput,
} from "@/lib/domain/finance"

type ProjectedCashFlowPanelProps = {
  lots: ProjectedCashFlowLotInput[]
}

const chartConfig = {
  cumulativeBalance: {
    theme: { light: "#0c502f", dark: "#5ec27e" },
    label: "Saldo acumulado",
  },
  inflow: { color: "#00bf63", label: "Entradas" },
  totalOutflow: { color: "#ff6f1e", label: "Saidas" },
} satisfies ChartConfig

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(`${value}T00:00:00`))
}

function parseNumber(value: string, fallback: number): number {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : fallback
}

export function ProjectedCashFlowPanel({ lots }: ProjectedCashFlowPanelProps) {
  const [selectedFarmId, setSelectedFarmId] = useState("all")
  const [selectedLotId, setSelectedLotId] = useState("all")
  const [weeks, setWeeks] = useState(12)
  const [saleWeek, setSaleWeek] = useState(12)
  const [pricePerArroba, setPricePerArroba] = useState(320)
  const {
    isUsingDefaultGmd,
    resetDefaultGmd,
    setCustomTargetDailyGainKg,
    targetDailyGainKg,
  } = useGmdProjectionTarget()
  const [feedPerHead, setFeedPerHead] = useState(28)
  const [healthPerHead, setHealthPerHead] = useState(6)
  const [handlingPerHead, setHandlingPerHead] = useState(4)
  const [operatingPerHead, setOperatingPerHead] = useState(8)
  const farms = Array.from(
    new Map(
      lots
        .filter((lot) => lot.farmId)
        .map((lot) => [
          lot.farmId ?? "",
          lot.farmName ?? "Fazenda sem nome",
        ])
    ).entries()
  )
  const availableLots =
    selectedFarmId === "all"
      ? lots
      : lots.filter((lot) => lot.farmId === selectedFarmId)
  const projection = buildProjectedCashFlow({
    costs: {
      feedPerHead,
      handlingPerHead,
      healthPerHead,
      operatingPerHead,
    },
    farmId: selectedFarmId === "all" ? undefined : selectedFarmId,
    lotId: selectedLotId === "all" ? undefined : selectedLotId,
    lots,
    pricePerArroba,
    saleWeek: Math.min(saleWeek, weeks),
    targetDailyGainKg,
    weeks,
  })
  const totals = projection.reduce(
    (total, week) => ({
      cumulativeBalance: week.cumulativeBalance,
      inflow: total.inflow + week.inflow,
      outflow: total.outflow + week.totalOutflow,
    }),
    { cumulativeBalance: 0, inflow: 0, outflow: 0 }
  )
  const chartData = projection.map((week) => ({
    ...week,
    label: `S${week.week}`,
  }))

  function updateFarm(value: string) {
    setSelectedFarmId(value)
    setSelectedLotId("all")
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">
            Fluxo de caixa projetado
          </h2>
          <p className="text-sm text-muted-foreground">
            Simula saidas semanais por lote e entrada esperada de venda futura.
          </p>
        </div>

        <div className="grid gap-3 lg:grid-cols-4">
          <div>
            <Label htmlFor="cash-farm">Fazenda</Label>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              id="cash-farm"
              onChange={(event) => updateFarm(event.target.value)}
              value={selectedFarmId}
            >
              <option value="all">Todas</option>
              {farms.map(([farmId, farmName]) => (
                <option key={farmId} value={farmId}>
                  {farmName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="cash-lot">Lote</Label>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              id="cash-lot"
              onChange={(event) => setSelectedLotId(event.target.value)}
              value={selectedLotId}
            >
              <option value="all">Todos</option>
              {availableLots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="cash-weeks">Semanas</Label>
            <Input
              id="cash-weeks"
              max={52}
              min={1}
              onChange={(event) =>
                setWeeks(
                  Math.min(52, Math.max(1, parseNumber(event.target.value, 12)))
                )
              }
              type="number"
              value={weeks}
            />
          </div>
          <div>
            <Label htmlFor="cash-sale-week">Semana da venda</Label>
            <Input
              id="cash-sale-week"
              max={weeks}
              min={1}
              onChange={(event) =>
                setSaleWeek(
                  Math.min(
                    weeks,
                    Math.max(1, parseNumber(event.target.value, weeks))
                  )
                )
              }
              type="number"
              value={saleWeek}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <Label htmlFor="cash-price">Preco R$/@</Label>
            <Input
              id="cash-price"
              min={0}
              onChange={(event) =>
                setPricePerArroba(
                  Math.max(0, parseNumber(event.target.value, 320))
                )
              }
              step={10}
              type="number"
              value={pricePerArroba}
            />
          </div>
          <GmdTargetField
            id="cash-gmd"
            isUsingDefault={isUsingDefaultGmd}
            label="GMD kg/dia"
            onReset={resetDefaultGmd}
            onValueChange={setCustomTargetDailyGainKg}
            value={targetDailyGainKg}
          />
          <div>
            <Label htmlFor="cash-feed">Racao/cab.</Label>
            <Input
              id="cash-feed"
              min={0}
              onChange={(event) =>
                setFeedPerHead(Math.max(0, parseNumber(event.target.value, 28)))
              }
              type="number"
              value={feedPerHead}
            />
          </div>
          <div>
            <Label htmlFor="cash-health">Sanidade/cab.</Label>
            <Input
              id="cash-health"
              min={0}
              onChange={(event) =>
                setHealthPerHead(Math.max(0, parseNumber(event.target.value, 6)))
              }
              type="number"
              value={healthPerHead}
            />
          </div>
          <div>
            <Label htmlFor="cash-handling">Manejo/cab.</Label>
            <Input
              id="cash-handling"
              min={0}
              onChange={(event) =>
                setHandlingPerHead(
                  Math.max(0, parseNumber(event.target.value, 4))
                )
              }
              type="number"
              value={handlingPerHead}
            />
          </div>
          <div>
            <Label htmlFor="cash-operating">Operac./cab.</Label>
            <Input
              id="cash-operating"
              min={0}
              onChange={(event) =>
                setOperatingPerHead(
                  Math.max(0, parseNumber(event.target.value, 8))
                )
              }
              type="number"
              value={operatingPerHead}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Saldo projetado</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.cumulativeBalance)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Entradas</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.inflow)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Saidas</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {formatCurrency(totals.outflow)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Lotes considerados</CardDescription>
            <CardTitle className="text-xl tabular-nums">
              {projection[0]?.lotCount ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Entradas, saidas e saldo acumulado</CardTitle>
          <CardDescription>
            A venda projetada aparece na semana escolhida e nao altera dados
            reais.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              <Bar
                dataKey="totalOutflow"
                fill="var(--color-totalOutflow)"
                name="Saidas"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="inflow"
                fill="var(--color-inflow)"
                name="Entradas"
                radius={[4, 4, 0, 0]}
              />
              <Line
                dataKey="cumulativeBalance"
                name="Saldo acumulado"
                stroke="var(--color-cumulativeBalance)"
                strokeWidth={2}
                type="monotone"
              />
            </ComposedChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fluxo semanal</CardTitle>
          <CardDescription>
            Saidas separadas por racao, sanidade, manejo e operacao.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Semana</TableHead>
                <TableHead className="text-right">Racao</TableHead>
                <TableHead className="text-right">Sanidade</TableHead>
                <TableHead className="text-right">Manejo</TableHead>
                <TableHead className="text-right">Operacao</TableHead>
                <TableHead className="text-right">Entradas</TableHead>
                <TableHead className="text-right">Saldo acum.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projection.map((week) => (
                <TableRow key={week.week}>
                  <TableCell>
                    S{week.week} - {formatDate(week.date)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(week.outflowFeed)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(week.outflowHealth)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(week.outflowHandling)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(week.outflowOperating)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(week.inflow)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(week.cumulativeBalance)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  )
}
