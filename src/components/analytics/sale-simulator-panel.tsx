"use client"

import { useState } from "react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  buildFeedingSaleSensitivity,
  simulateFeedingSaleScenario,
} from "@/lib/domain/finance"

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    currency: "BRL",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value)
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
  }).format(value)
}

function formatPercent(value: number | null): string {
  if (value === null) {
    return "-"
  }

  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
    style: "percent",
  }).format(value)
}

function parseNumber(value: string, fallback: number): number {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : fallback
}

function heatClass(profit: number): string {
  if (profit >= 20_000) {
    return "bg-primary text-primary-foreground"
  }

  if (profit >= 0) {
    return "bg-primary/15 text-primary"
  }

  if (profit >= -10_000) {
    return "bg-orange-500/15 text-orange-700 dark:text-orange-300"
  }

  return "bg-destructive/15 text-destructive"
}

export function SaleSimulatorPanel() {
  const [quantity, setQuantity] = useState(40)
  const [initialWeightKg, setInitialWeightKg] = useState(320)
  const [purchasePricePerKg, setPurchasePricePerKg] = useState(10)
  const [targetDailyGainKg, setTargetDailyGainKg] = useState(1.2)
  const [daysOnFeed, setDaysOnFeed] = useState(100)
  const [salePricePerArroba, setSalePricePerArroba] = useState(320)
  const [weeklyCostPerHead, setWeeklyCostPerHead] = useState(45)
  const input = {
    daysOnFeed,
    initialWeightKg,
    purchasePricePerKg,
    quantity,
    salePricePerArroba,
    targetDailyGainKg,
    weeklyCostPerHead,
  }
  const result = simulateFeedingSaleScenario(input)
  const sensitivity = buildFeedingSaleSensitivity({ input })
  const gainRows = Array.from(
    new Set(sensitivity.map((cell) => cell.dailyGainKg))
  ).sort((a, b) => b - a)
  const priceColumns = Array.from(
    new Set(sensitivity.map((cell) => cell.salePricePerArroba))
  ).sort((a, b) => a - b)

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="font-heading text-lg font-semibold">
          Simulador de compra e venda
        </h2>
        <p className="text-sm text-muted-foreground">
          Teste preco de compra, ganho, tempo e venda sem alterar dados reais.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Parametros do cenario</CardTitle>
            <CardDescription>
              A simulacao recalcula lucro, margem e break-even em tempo real.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <Label htmlFor="sim-quantity">Cabecas</Label>
                <Input
                  id="sim-quantity"
                  min={1}
                  onChange={(event) =>
                    setQuantity(
                      Math.max(1, parseNumber(event.target.value, 40))
                    )
                  }
                  type="number"
                  value={quantity}
                />
              </div>
              <div>
                <Label htmlFor="sim-weight">Peso compra kg</Label>
                <Input
                  id="sim-weight"
                  min={1}
                  onChange={(event) =>
                    setInitialWeightKg(
                      Math.max(1, parseNumber(event.target.value, 320))
                    )
                  }
                  type="number"
                  value={initialWeightKg}
                />
              </div>
              <div>
                <Label htmlFor="sim-purchase">Compra R$/kg</Label>
                <Input
                  id="sim-purchase"
                  min={0}
                  onChange={(event) =>
                    setPurchasePricePerKg(
                      Math.max(0, parseNumber(event.target.value, 10))
                    )
                  }
                  step={0.1}
                  type="number"
                  value={purchasePricePerKg}
                />
              </div>
              <div>
                <Label htmlFor="sim-gmd">GMD kg/dia</Label>
                <Input
                  id="sim-gmd"
                  min={0}
                  onChange={(event) =>
                    setTargetDailyGainKg(
                      Math.max(0, parseNumber(event.target.value, 1.2))
                    )
                  }
                  step={0.05}
                  type="number"
                  value={targetDailyGainKg}
                />
              </div>
              <div>
                <Label htmlFor="sim-days">Dias de engorda</Label>
                <Input
                  id="sim-days"
                  min={1}
                  onChange={(event) =>
                    setDaysOnFeed(
                      Math.max(1, parseNumber(event.target.value, 100))
                    )
                  }
                  type="number"
                  value={daysOnFeed}
                />
              </div>
              <div>
                <Label htmlFor="sim-sale">Venda R$/@</Label>
                <Input
                  id="sim-sale"
                  min={0}
                  onChange={(event) =>
                    setSalePricePerArroba(
                      Math.max(0, parseNumber(event.target.value, 320))
                    )
                  }
                  step={10}
                  type="number"
                  value={salePricePerArroba}
                />
              </div>
              <div>
                <Label htmlFor="sim-weekly-cost">Custo sem./cab.</Label>
                <Input
                  id="sim-weekly-cost"
                  min={0}
                  onChange={(event) =>
                    setWeeklyCostPerHead(
                      Math.max(0, parseNumber(event.target.value, 45))
                    )
                  }
                  type="number"
                  value={weeklyCostPerHead}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resultado estimado</CardTitle>
            <CardDescription>
              Receita liquida ja considera Funrural.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <Metric label="Lucro estimado" value={formatCurrency(result.profit)} />
              <Metric label="Margem" value={formatPercent(result.marginPercent)} />
              <Metric
                label="Break-even"
                value={
                  result.breakEvenPricePerArroba === null
                    ? "-"
                    : `${formatCurrency(result.breakEvenPricePerArroba)}/@`
                }
              />
              <Metric
                label="Peso final"
                value={`${formatNumber(result.finalWeightKg)} kg`}
              />
              <Metric label="Custo total" value={formatCurrency(result.totalCost)} />
              <Metric
                label="Receita liquida"
                value={formatCurrency(result.netRevenue)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sensibilidade de lucro</CardTitle>
          <CardDescription>
            Linhas variam GMD e colunas variam preco de venda por arroba.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <div
            className="grid min-w-[620px] gap-1 text-xs"
            style={{
              gridTemplateColumns: `88px repeat(${priceColumns.length}, minmax(92px, 1fr))`,
            }}
          >
            <div className="rounded-md bg-muted p-2 font-medium">GMD / preco</div>
            {priceColumns.map((price) => (
              <div className="rounded-md bg-muted p-2 text-center font-medium" key={price}>
                {formatCurrency(price)}/@
              </div>
            ))}
            {gainRows.map((gain) => (
              <div className="contents" key={gain}>
                <div className="rounded-md bg-muted p-2 font-medium">
                  {formatNumber(gain)} kg/dia
                </div>
                {priceColumns.map((price) => {
                  const cell = sensitivity.find(
                    (item) =>
                      item.dailyGainKg === gain &&
                      item.salePricePerArroba === price
                  )
                  const profit = cell?.profit ?? 0

                  return (
                    <div
                      className={`rounded-md p-2 text-center font-medium tabular-nums ${heatClass(profit)}`}
                      key={`${gain}-${price}`}
                    >
                      {formatCurrency(profit)}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  )
}
