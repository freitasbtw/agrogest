"use client"

import { useMemo, useState } from "react"
import {
  BadgeDollarSignIcon,
  HandshakeIcon,
  LoaderCircleIcon,
  PercentIcon,
  PlusIcon,
  SearchIcon,
  TrendingUpIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
  funruralRates,
  lotSaleResponseSchema,
} from "@/lib/schemas/agro"
import type {
  AnimalLot,
  ExpenseAllocation,
  LotSale,
} from "@/lib/supabase/database.types"

type SalesManagerProps = {
  allocations: ExpenseAllocation[]
  initialSales: LotSale[]
  lots: AnimalLot[]
}

type SaleDraft = {
  average_weight_kg: string
  buyer_name: string
  disclassification_discount: string
  lot_id: string
  price_per_arroba: string
  sale_date: string
}

type SelectItemOption = {
  label: string
  value: string
}

type SaleValues = {
  arrobasPerAnimal: number
  costTotal: number
  disclassificationDiscount: number
  funruralAmount: number
  grossRevenue: number
  inssAmount: number
  netRevenue: number
  ratAmount: number
  result: number
  senarAmount: number
  totalArrobas: number
}

const noLotValue = "selecione-lote"

const emptyDraft: SaleDraft = {
  average_weight_kg: "",
  buyer_name: "",
  disclassification_discount: "0",
  lot_id: noLotValue,
  price_per_arroba: "",
  sale_date: "",
}

function SelectField({
  items,
  label,
  onValueChange,
  value,
}: {
  items: SelectItemOption[]
  label: string
  onValueChange: (value: string) => void
  value: string
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select<string>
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

function numberFromDraft(value: string): number {
  return Number(value || 0)
}

function calculateSaleValues({
  allocatedExpenses,
  averageWeightKg,
  disclassificationDiscount,
  lot,
  pricePerArroba,
}: {
  allocatedExpenses: number
  averageWeightKg: number
  disclassificationDiscount: number
  lot: AnimalLot | null
  pricePerArroba: number
}): SaleValues {
  const quantity = lot?.quantity ?? 0
  const costTotal = (lot?.initial_cost ?? 0) + allocatedExpenses
  const arrobasPerAnimal = averageWeightKg / 15
  const totalArrobas = quantity * arrobasPerAnimal
  const grossRevenue = totalArrobas * pricePerArroba
  const inssAmount = grossRevenue * funruralRates.inss
  const ratAmount = grossRevenue * funruralRates.rat
  const senarAmount = grossRevenue * funruralRates.senar
  const funruralAmount = inssAmount + ratAmount + senarAmount
  const netRevenue =
    grossRevenue - funruralAmount - disclassificationDiscount

  return {
    arrobasPerAnimal,
    costTotal,
    disclassificationDiscount,
    funruralAmount,
    grossRevenue,
    inssAmount,
    netRevenue,
    ratAmount,
    result: netRevenue - costTotal,
    senarAmount,
    totalArrobas,
  }
}

export function SalesManager({
  allocations,
  initialSales,
  lots,
}: SalesManagerProps) {
  const [draft, setDraft] = useState<SaleDraft>(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [sales, setSales] = useState(initialSales)
  const [saleSearch, setSaleSearch] = useState("")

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

  const lotById = useMemo(() => {
    return new Map(lots.map((lot) => [lot.id, lot]))
  }, [lots])

  const soldLotIds = useMemo(() => {
    return new Set(sales.map((sale) => sale.lot_id))
  }, [sales])

  const availableLots = useMemo(
    () => lots.filter((lot) => lot.quantity > 0 && !soldLotIds.has(lot.id)),
    [lots, soldLotIds]
  )

  const lotItems = useMemo(
    () => [
      { label: "Selecione um lote", value: noLotValue },
      ...availableLots.map((lot) => ({
        label: `${lot.name} (${formatNumber(lot.quantity)} cabecas)`,
        value: lot.id,
      })),
    ],
    [availableLots]
  )

  const selectedLot =
    draft.lot_id === noLotValue ? null : lotById.get(draft.lot_id) ?? null
  const selectedAllocatedExpenses = selectedLot
    ? allocatedAmountByLotId.get(selectedLot.id) ?? 0
    : 0
  const preview = calculateSaleValues({
    allocatedExpenses: selectedAllocatedExpenses,
    averageWeightKg: numberFromDraft(draft.average_weight_kg),
    disclassificationDiscount: numberFromDraft(draft.disclassification_discount),
    lot: selectedLot,
    pricePerArroba: numberFromDraft(draft.price_per_arroba),
  })

  const saleRows = useMemo(
    () =>
      sales.map((sale) => {
        const lot = lotById.get(sale.lot_id) ?? null
        const allocatedExpenses = lot
          ? allocatedAmountByLotId.get(lot.id) ?? 0
          : 0

        return {
          lot,
          sale,
          values: calculateSaleValues({
            allocatedExpenses,
            averageWeightKg: sale.average_weight_kg,
            disclassificationDiscount: sale.disclassification_discount,
            lot,
            pricePerArroba: sale.price_per_arroba,
          }),
        }
      }),
    [allocatedAmountByLotId, lotById, sales]
  )

  const totals = useMemo(() => {
    return saleRows.reduce(
      (current, row) => ({
        costTotal: current.costTotal + row.values.costTotal,
        funruralAmount: current.funruralAmount + row.values.funruralAmount,
        grossRevenue: current.grossRevenue + row.values.grossRevenue,
        netRevenue: current.netRevenue + row.values.netRevenue,
        result: current.result + row.values.result,
      }),
      {
        costTotal: 0,
        funruralAmount: 0,
        grossRevenue: 0,
        netRevenue: 0,
        result: 0,
      }
    )
  }, [saleRows])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (draft.lot_id === noLotValue) {
      setError("Selecione um lote para registrar a venda.")
      return
    }

    setIsPending(true)

    const payload = {
      average_weight_kg: Number(draft.average_weight_kg),
      buyer_name: draft.buyer_name,
      disclassification_discount: Number(draft.disclassification_discount || 0),
      lot_id: draft.lot_id,
      price_per_arroba: Number(draft.price_per_arroba),
      sale_date: draft.sale_date,
    }

    try {
      const response = await fetch("/api/lot-sales", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel registrar a venda.")
        setError(message)
        toast.error(message)
        return
      }

      const parsed = lotSaleResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou uma venda em formato inesperado.")
        toast.error("A API retornou uma venda em formato inesperado.")
        return
      }

      setSales((current) => [parsed.data.sale, ...current])
      setDraft(emptyDraft)
      toast.success("Venda registrada com sucesso.")
    } catch {
      setError("Nao foi possivel conectar a API de vendas.")
      toast.error("Nao foi possivel conectar a API de vendas.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Receita bruta</CardTitle>
            <CardDescription>Valor antes de encargos</CardDescription>
            <CardAction>
              <BadgeDollarSignIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(totals.grossRevenue)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Funrural</CardTitle>
            <CardDescription>1,63% sobre receita</CardDescription>
            <CardAction>
              <PercentIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(totals.funruralAmount)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Liquido</CardTitle>
            <CardDescription>Apos descontos e encargos</CardDescription>
            <CardAction>
              <HandshakeIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(totals.netRevenue)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Resultado</CardTitle>
            <CardDescription>Liquido menos custo</CardDescription>
            <CardAction>
              <TrendingUpIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {formatCurrency(totals.result)}
            </div>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(320px,440px)_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Registrar venda do lote</CardTitle>
            <CardDescription>
              Informe peso medio, arroba, comprador e desconto manual.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
              {error && (
                <Alert variant="destructive">
                  <AlertTitle>Erro na venda</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <FieldGroup>
                <SelectField
                  items={lotItems}
                  label="Lote vendido"
                  onValueChange={(value) =>
                    setDraft((current) => ({ ...current, lot_id: value }))
                  }
                  value={draft.lot_id}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="sale-date">Data da venda</FieldLabel>
                    <Input
                      id="sale-date"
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
                    <FieldLabel htmlFor="sale-buyer">Comprador</FieldLabel>
                    <Input
                      id="sale-buyer"
                      maxLength={160}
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
                    <FieldLabel htmlFor="sale-average-weight">
                      Peso medio
                    </FieldLabel>
                    <Input
                      id="sale-average-weight"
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
                    <FieldLabel htmlFor="sale-arroba-price">
                      Preco da arroba
                    </FieldLabel>
                    <Input
                      id="sale-arroba-price"
                      min="0.01"
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          price_per_arroba: event.target.value,
                        }))
                      }
                      required
                      step="0.01"
                      type="number"
                      value={draft.price_per_arroba}
                    />
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="sale-discount">
                    Desconto por desclassificacao
                  </FieldLabel>
                  <Input
                    id="sale-discount"
                    min="0"
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        disclassification_discount: event.target.value,
                      }))
                    }
                    required
                    step="0.01"
                    type="number"
                    value={draft.disclassification_discount}
                  />
                </Field>
              </FieldGroup>

              <div className="grid gap-2 rounded-lg bg-muted/40 p-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Arrobas por animal</span>
                  <span className="font-medium">
                    {formatNumber(preview.arrobasPerAnimal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Arrobas totais</span>
                  <span className="font-medium">
                    {formatNumber(preview.totalArrobas)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Receita bruta</span>
                  <span className="font-medium">
                    {formatCurrency(preview.grossRevenue)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">
                    INSS 1,32% / RAT 0,11% / Senar 0,2%
                  </span>
                  <span className="font-medium">
                    {formatCurrency(preview.funruralAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Liquido previsto</span>
                  <span className="font-medium">
                    {formatCurrency(preview.netRevenue)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Custo do lote</span>
                  <span className="font-medium">
                    {formatCurrency(preview.costTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t pt-2">
                  <span className="font-medium">Resultado previsto</span>
                  <span className="font-semibold">
                    {formatCurrency(preview.result)}
                  </span>
                </div>
              </div>

              <Button disabled={isPending || !availableLots.length} type="submit">
                {isPending ? (
                  <LoaderCircleIcon data-icon="inline-start" />
                ) : (
                  <PlusIcon data-icon="inline-start" />
                )}
                Registrar venda
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Vendas registradas</CardTitle>
            <CardDescription>
              Receita, Funrural, desconto e resultado por lote.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="relative max-w-xs">
              <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                className="pl-8"
                onChange={(e) => setSaleSearch(e.target.value)}
                placeholder="Buscar por lote ou comprador..."
                type="search"
                value={saleSearch}
              />
            </div>
            <Table className="min-w-[980px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Lote</TableHead>
                  <TableHead>Comprador</TableHead>
                  <TableHead className="text-right">Peso / arrobas</TableHead>
                  <TableHead className="text-right">Receita</TableHead>
                  <TableHead className="text-right">Encargos</TableHead>
                  <TableHead className="text-right">Liquido</TableHead>
                  <TableHead className="text-right">Resultado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {saleRows.filter(({ lot, sale }) => {
                  const term = saleSearch.trim().toLowerCase()
                  return !term || (lot?.name ?? "").toLowerCase().includes(term) || sale.buyer_name.toLowerCase().includes(term)
                }).length ? (
                  saleRows.filter(({ lot, sale }) => {
                    const term = saleSearch.trim().toLowerCase()
                    return !term || (lot?.name ?? "").toLowerCase().includes(term) || sale.buyer_name.toLowerCase().includes(term)
                  }).map(({ lot, sale, values }) => (
                    <TableRow key={sale.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium">
                            {lot?.name ?? "Lote removido"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(sale.sale_date)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{sale.buyer_name}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col gap-1">
                          <span>{formatNumber(sale.average_weight_kg)} kg</span>
                          <span className="text-xs text-muted-foreground">
                            {formatNumber(values.totalArrobas)} @
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(values.grossRevenue)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col gap-1">
                          <span>{formatCurrency(values.funruralAmount)}</span>
                          <span className="text-xs text-muted-foreground">
                            Desc. {formatCurrency(values.disclassificationDiscount)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(values.netRevenue)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(values.result)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      className="h-28 text-center text-muted-foreground"
                      colSpan={7}
                    >
                      {saleSearch
                        ? `Nenhuma venda encontrada para "${saleSearch}".`
                        : "Nenhuma venda registrada."}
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
