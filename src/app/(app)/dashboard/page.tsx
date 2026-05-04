import Link from "next/link"
import {
  ActivityIcon,
  AlertTriangleIcon,
  BeefIcon,
  HandshakeIcon,
  MapPinnedIcon,
  ReceiptTextIcon,
} from "lucide-react"

import {
  HealthStatusChart,
  SpeciesChart,
} from "@/components/dashboard/dashboard-charts"
import { SetupNotice } from "@/components/setup-notice"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  animalHealthStatusLabels,
  animalLotAgeRangeLabels,
  animalLotEntryTypeLabels,
  animalLotSexLabels,
  animalSpeciesLabels,
  cultureTypeLabels,
} from "@/lib/schemas/agro"
import { getDashboardData } from "@/lib/data/agro"

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
  }).format(value)
}

function formatInteger(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value)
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
    month: "short",
  }).format(new Date(`${value}T00:00:00`))
}

export default async function DashboardPage() {
  const result = await getDashboardData()
  const { breeds, farms, healthChart, lots, metrics, speciesChart } = result.data
  const recentFarms = farms.slice(0, 5)
  const recentLots = lots.slice(0, 5)
  const breedNameById = new Map(breeds.map((breed) => [breed.id, breed.name]))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-normal">
          Dashboard operacional
        </h1>
        <p className="text-sm text-muted-foreground">
          Indicadores rapidos de fazendas, area produtiva e rebanho.
        </p>
      </div>

      {result.error && <SetupNotice message={result.error} />}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Fazendas</CardTitle>
            <CardDescription>Unidades cadastradas</CardDescription>
            <CardAction>
              <MapPinnedIcon aria-hidden="true" className="size-5 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{metrics.farmCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatNumber(metrics.totalAreaHectares)} ha total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Rebanho</CardTitle>
            <CardDescription>Total de animais ativos</CardDescription>
            <CardAction>
              <BeefIcon aria-hidden="true" className="size-5 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(metrics.animalCount)}
            </div>
            {metrics.treatmentCount > 0 ? (
              <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                <AlertTriangleIcon aria-hidden="true" className="size-3" />
                {formatInteger(metrics.treatmentCount)} em tratamento
              </p>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">
                {formatInteger(metrics.lotCount)} lotes · {formatInteger(metrics.recentEntryCount)} entradas recentes
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Despesas</CardTitle>
            <CardDescription>Total lancado</CardDescription>
            <CardAction>
              <ReceiptTextIcon aria-hidden="true" className="size-5 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(metrics.expenseTotal)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Vendas</CardTitle>
            <CardDescription>Registros de venda</CardDescription>
            <CardAction>
              <HandshakeIcon aria-hidden="true" className="size-5 text-muted-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">
              {formatInteger(metrics.salesCount)}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Status sanitario</CardTitle>
            <CardDescription>Distribuicao do rebanho por status</CardDescription>
          </CardHeader>
          <CardContent>
            {healthChart.length ? (
              <HealthStatusChart healthChart={healthChart} speciesChart={speciesChart} />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-lg border text-sm text-muted-foreground">
                Nenhum animal cadastrado.
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Especies</CardTitle>
            <CardDescription>Composicao atual do rebanho</CardDescription>
          </CardHeader>
          <CardContent>
            {speciesChart.length ? (
              <SpeciesChart healthChart={healthChart} speciesChart={speciesChart} />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-lg border text-sm text-muted-foreground">
                Nenhum animal cadastrado.
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Fazendas recentes</CardTitle>
            <CardDescription>Ultimos cadastros de propriedades</CardDescription>
            <CardAction>
              <Button
                nativeButton={false}
                render={<Link href="/farms" />}
                variant="outline"
              >
                Ver fazendas
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table className="min-w-[520px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cultura</TableHead>
                  <TableHead className="text-right">Area</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentFarms.length ? (
                  recentFarms.map((farm) => (
                    <TableRow key={farm.id}>
                      <TableCell className="font-medium">{farm.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {cultureTypeLabels[farm.culture_type]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatNumber(farm.area_hectares)} ha
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell className="h-24 text-center text-muted-foreground" colSpan={3}>
                      Nenhuma fazenda cadastrada.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Lotes recentes</CardTitle>
            <CardDescription>Ultimas entradas de lotes</CardDescription>
            <CardAction>
              <Button
                nativeButton={false}
                render={<Link href="/animals" />}
                variant="outline"
              >
                Ver lotes
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table className="min-w-[620px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Lote</TableHead>
                  <TableHead>Entrada</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentLots.length ? (
                  recentLots.map((lot) => (
                    <TableRow key={lot.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium">{lot.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {animalSpeciesLabels[lot.species]} /{" "}
                            {breedNameById.get(lot.breed_id) ?? "Raca removida"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {animalLotSexLabels[lot.sex]} /{" "}
                            {animalLotAgeRangeLabels[lot.age_range]} meses
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant="secondary">
                            {animalLotEntryTypeLabels[lot.entry_type]}
                          </Badge>
                          <Badge
                            variant={
                              lot.health_status === "tratamento" ||
                              lot.health_status === "quarentena"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {animalHealthStatusLabels[lot.health_status]}
                          </Badge>
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <ActivityIcon aria-hidden="true" className="size-4" />
                            {formatDate(lot.entry_date)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatInteger(lot.quantity)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell className="h-24 text-center text-muted-foreground" colSpan={3}>
                      Nenhum lote cadastrado.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
