"use client"

import { useState } from "react"

import { Badge } from "@/components/ui/badge"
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
  buildLotCostPerArrobaSummaries,
  buildLotGmdSummaries,
  buildLotRiskSummaries,
  type LotCostPerArrobaExpenseInput,
  type LotCostPerArrobaLotInput,
  type LotCostPerArrobaSaleInput,
  type LotGmdLotInput,
  type LotGmdSaleInput,
  type LotMarginSummary,
  type LotRiskSeverity,
} from "@/lib/domain/finance"

type LossInput = {
  lotId: string | null
  quantity: number
}

type LotRiskAlertsPanelProps = {
  costExpenseAllocations: LotCostPerArrobaExpenseInput[]
  costLots: LotCostPerArrobaLotInput[]
  costSales: LotCostPerArrobaSaleInput[]
  gmdLots: LotGmdLotInput[]
  gmdSales: LotGmdSaleInput[]
  losses: LossInput[]
  margins: LotMarginSummary[]
}

function formatPercent(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
    style: "percent",
  }).format(value)
}

function severityVariant(
  severity: LotRiskSeverity
): "default" | "destructive" | "outline" | "secondary" {
  if (severity === "vermelho") return "destructive"
  if (severity === "amarelo") return "outline"
  return "secondary"
}

function severityLabel(severity: LotRiskSeverity): string {
  if (severity === "vermelho") return "Vermelho"
  if (severity === "amarelo") return "Amarelo"
  return "Verde"
}

export function LotRiskAlertsPanel({
  costExpenseAllocations,
  costLots,
  costSales,
  gmdLots,
  gmdSales,
  losses,
  margins,
}: LotRiskAlertsPanelProps) {
  const {
    isUsingDefaultGmd,
    resetDefaultGmd,
    setCustomTargetDailyGainKg,
    targetDailyGainKg,
  } = useGmdProjectionTarget()
  const [targetCostPerArroba, setTargetCostPerArroba] = useState(300)
  const [marginWarningPercent, setMarginWarningPercent] = useState(10)
  const [mortalityYellowPercent, setMortalityYellowPercent] = useState(2)
  const [mortalityRedPercent, setMortalityRedPercent] = useState(5)
  const costSummaries = buildLotCostPerArrobaSummaries({
    expenseAllocations: costExpenseAllocations,
    lots: costLots,
    sales: costSales,
    targetCostPerArroba,
    targetDailyGainKg,
  })
  const gmdSummaries = buildLotGmdSummaries({
    lots: gmdLots,
    sales: gmdSales,
    targetDailyGainKg,
  })
  const lossesByLotId = losses.reduce((map, loss) => {
    if (loss.lotId) {
      map.set(loss.lotId, (map.get(loss.lotId) ?? 0) + loss.quantity)
    }

    return map
  }, new Map<string, number>())
  const riskSummaries = buildLotRiskSummaries({
    lots: margins.map((margin) => {
      const cost = costSummaries.find((item) => item.lotId === margin.lotId)
      const gmd = gmdSummaries.find((item) => item.lotId === margin.lotId)

      return {
        actualDailyGainKg: gmd?.actualDailyGainKg ?? null,
        costPerProducedArroba: cost?.costPerProducedArroba ?? null,
        currentQuantity: margin.currentQuantity,
        initialQuantity: margin.initialQuantity,
        lotId: margin.lotId,
        marginPercent: margin.marginPercent,
        name: margin.name,
        projectedMargin: margin.projectedMargin,
        targetCostPerArroba,
        targetDailyGainKg,
        totalLosses: lossesByLotId.get(margin.lotId) ?? 0,
      }
    }),
    thresholds: {
      marginWarningPercent: marginWarningPercent / 100,
      mortalityRedPercent: mortalityRedPercent / 100,
      mortalityYellowPercent: mortalityYellowPercent / 100,
    },
  })
  const redCount = riskSummaries.filter(
    (summary) => summary.severity === "vermelho"
  ).length
  const yellowCount = riskSummaries.filter(
    (summary) => summary.severity === "amarelo"
  ).length
  const greenCount = riskSummaries.filter(
    (summary) => summary.severity === "verde"
  ).length

  function updateNumber(
    value: string,
    setter: (value: number) => void,
    fallback: number
  ) {
    const parsed = Number(value)
    setter(Number.isFinite(parsed) ? Math.max(0, parsed) : fallback)
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="font-heading text-lg font-semibold">
          Alertas financeiros e zootecnicos
        </h2>
        <p className="text-sm text-muted-foreground">
          Semaforo por lote com motivo do desvio e tipo de impacto.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Vermelho</CardDescription>
            <CardTitle className="text-xl tabular-nums">{redCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Amarelo</CardDescription>
            <CardTitle className="text-xl tabular-nums">{yellowCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Verde</CardDescription>
            <CardTitle className="text-xl tabular-nums">{greenCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Criterios configuraveis</CardTitle>
          <CardDescription>
            Vermelho: margem negativa, custo/@ 15% acima da meta, perdas
            criticas ou GMD muito abaixo da meta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <Label htmlFor="risk-margin">Margem alerta %</Label>
              <Input
                id="risk-margin"
                min={0}
                onChange={(event) =>
                  updateNumber(event.target.value, setMarginWarningPercent, 10)
                }
                type="number"
                value={marginWarningPercent}
              />
            </div>
            <div>
              <Label htmlFor="risk-cost">Meta R$/@</Label>
              <Input
                id="risk-cost"
                min={0}
                onChange={(event) =>
                  updateNumber(event.target.value, setTargetCostPerArroba, 300)
                }
                step={10}
                type="number"
                value={targetCostPerArroba}
              />
            </div>
            <GmdTargetField
              id="risk-gmd"
              isUsingDefault={isUsingDefaultGmd}
              label="Meta GMD"
              onReset={resetDefaultGmd}
              onValueChange={setCustomTargetDailyGainKg}
              value={targetDailyGainKg}
            />
            <div>
              <Label htmlFor="risk-mortality-yellow">Baixas amarelo %</Label>
              <Input
                id="risk-mortality-yellow"
                min={0}
                onChange={(event) =>
                  updateNumber(event.target.value, setMortalityYellowPercent, 2)
                }
                step={0.5}
                type="number"
                value={mortalityYellowPercent}
              />
            </div>
            <div>
              <Label htmlFor="risk-mortality-red">Baixas vermelho %</Label>
              <Input
                id="risk-mortality-red"
                min={0}
                onChange={(event) =>
                  updateNumber(event.target.value, setMortalityRedPercent, 5)
                }
                step={0.5}
                type="number"
                value={mortalityRedPercent}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Painel de risco por lote</CardTitle>
          <CardDescription>
            Alertas financeiros e zootecnicos ficam separados por categoria.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lote</TableHead>
                <TableHead>Risco</TableHead>
                <TableHead className="text-right">Baixas</TableHead>
                <TableHead>Alertas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {riskSummaries.length ? (
                riskSummaries.map((summary) => (
                  <TableRow key={summary.lotId}>
                    <TableCell className="font-medium">{summary.name}</TableCell>
                    <TableCell>
                      <Badge variant={severityVariant(summary.severity)}>
                        {severityLabel(summary.severity)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatPercent(summary.mortalityPercent)}
                    </TableCell>
                    <TableCell>
                      {summary.alerts.length ? (
                        <div className="flex flex-wrap gap-1.5">
                          {summary.alerts.map((alert) => (
                            <Badge
                              key={`${summary.lotId}-${alert.metric}-${alert.message}`}
                              variant={
                                alert.severity === "vermelho"
                                  ? "destructive"
                                  : "outline"
                              }
                            >
                              {alert.category}: {alert.metric}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          Sem desvios relevantes
                        </span>
                      )}
                      {summary.alerts.length > 0 && (
                        <div className="mt-1 space-y-1 text-xs text-muted-foreground">
                          {summary.alerts.map((alert) => (
                            <p key={`${summary.lotId}-${alert.message}`}>
                              {alert.message}
                            </p>
                          ))}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    className="h-24 text-center text-muted-foreground"
                    colSpan={4}
                  >
                    Nenhum lote cadastrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  )
}
