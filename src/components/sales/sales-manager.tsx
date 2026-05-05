"use client"

import { useMemo, useState } from "react"
import {
  BadgeDollarSignIcon,
  DatabaseIcon,
  HandshakeIcon,
  LoaderCircleIcon,
  PercentIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  Share2Icon,
  TrendingUpIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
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
  animalLotAgeRangeLabels,
  animalLotSexLabels,
  animalSpeciesLabels,
  funruralRates,
  lotSaleMutationResponseSchema,
  salePriceReferenceResponseSchema,
} from "@/lib/schemas/agro"
import type {
  AnimalLot,
  ExpenseAllocation,
  LotSale,
  SalePriceReference,
} from "@/lib/supabase/database.types"

type SalesManagerProps = {
  allocations: ExpenseAllocation[]
  initialPriceReferences: SalePriceReference[]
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
const priceReferenceContributionSuppressedKey =
  "agrogest:price-reference-contribution-suppressed"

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

function formatMonth(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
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

function getSaleQuantity(sale: LotSale, lot: AnimalLot | null): number {
  const recordedQuantity = (sale as Partial<LotSale>).quantity_sold

  if (typeof recordedQuantity === "number" && Number.isFinite(recordedQuantity)) {
    return recordedQuantity
  }

  if (lot && lot.quantity > 0) {
    return lot.quantity
  }

  return lot?.initial_quantity ?? 0
}

function formatLotProfile(
  reference: Pick<SalePriceReference, "age_range" | "sex" | "species">
): string {
  return `${animalSpeciesLabels[reference.species]} / ${
    animalLotSexLabels[reference.sex]
  } / ${animalLotAgeRangeLabels[reference.age_range]} meses`
}

function shouldAskPriceReferenceContribution(): boolean {
  if (typeof window === "undefined") {
    return false
  }

  try {
    return (
      window.localStorage.getItem(priceReferenceContributionSuppressedKey) !==
      "true"
    )
  } catch {
    return true
  }
}

function suppressPriceReferenceContribution(): void {
  if (typeof window === "undefined") {
    return
  }

  try {
    window.localStorage.setItem(priceReferenceContributionSuppressedKey, "true")
  } catch {
    // The preference is optional; blocked storage should not affect the sale flow.
  }
}

function calculateSaleValues({
  allocatedExpenses,
  averageWeightKg,
  disclassificationDiscount,
  lot,
  pricePerArroba,
  quantity,
}: {
  allocatedExpenses: number
  averageWeightKg: number
  disclassificationDiscount: number
  lot: AnimalLot | null
  pricePerArroba: number
  quantity?: number
}): SaleValues {
  const saleQuantity = quantity ?? lot?.quantity ?? 0
  const costTotal = (lot?.initial_cost ?? 0) + allocatedExpenses
  const arrobasPerAnimal = averageWeightKg / 15
  const totalArrobas = saleQuantity * arrobasPerAnimal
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
  initialPriceReferences,
  initialSales,
  lots,
}: SalesManagerProps) {
  const [draft, setDraft] = useState<SaleDraft>(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [isUndoingSale, setIsUndoingSale] = useState(false)
  const [isContributingPriceReference, setIsContributingPriceReference] =
    useState(false)
  const [priceReferenceContext, setPriceReferenceContext] = useState<{
    lot: AnimalLot | null
    sale: LotSale
  } | null>(null)
  const [priceReferences, setPriceReferences] = useState(initialPriceReferences)
  const [lotSnapshots, setLotSnapshots] = useState(lots)
  const [sales, setSales] = useState(initialSales)
  const [saleSearch, setSaleSearch] = useState("")
  const [saleToUndo, setSaleToUndo] = useState<{
    lot: AnimalLot | null
    sale: LotSale
    values: SaleValues
  } | null>(null)
  const [
    shouldSkipPriceReferenceContribution,
    setShouldSkipPriceReferenceContribution,
  ] = useState(false)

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
    return new Map(lotSnapshots.map((lot) => [lot.id, lot]))
  }, [lotSnapshots])

  const soldLotIds = useMemo(() => {
    return new Set(sales.map((sale) => sale.lot_id))
  }, [sales])

  const availableLots = useMemo(
    () =>
      lotSnapshots.filter((lot) => lot.quantity > 0 && !soldLotIds.has(lot.id)),
    [lotSnapshots, soldLotIds]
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
        const quantitySold = getSaleQuantity(sale, lot)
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
            quantity: quantitySold,
          }),
          quantitySold,
        }
      }),
    [allocatedAmountByLotId, lotById, sales]
  )

  const filteredSaleRows = useMemo(() => {
    const term = saleSearch.trim().toLowerCase()

    if (!term) {
      return saleRows
    }

    return saleRows.filter(({ lot, sale }) => {
      return (
        (lot?.name ?? "").toLowerCase().includes(term) ||
        sale.buyer_name.toLowerCase().includes(term)
      )
    })
  }, [saleRows, saleSearch])

  const priceReferenceStats = useMemo(() => {
    if (priceReferences.length === 0) {
      return null
    }

    const totalPrice = priceReferences.reduce(
      (total, reference) => total + reference.price_per_arroba,
      0
    )

    return {
      averagePrice: totalPrice / priceReferences.length,
      count: priceReferences.length,
      latestMonth: priceReferences[0]?.sale_month ?? null,
    }
  }, [priceReferences])

  const recentPriceReferences = useMemo(
    () => priceReferences.slice(0, 5),
    [priceReferences]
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

      const parsed = lotSaleMutationResponseSchema.safeParse(body)

      if (!parsed.success) {
        setError("A API retornou uma venda em formato inesperado.")
        toast.error("A API retornou uma venda em formato inesperado.")
        return
      }

      setLotSnapshots((current) =>
        current.map((lot) =>
          lot.id === parsed.data.lot.id ? parsed.data.lot : lot
        )
      )
      setSales((current) => [parsed.data.sale, ...current])
      setDraft(emptyDraft)
      toast.success("Venda registrada com sucesso.")

      if (shouldAskPriceReferenceContribution()) {
        setShouldSkipPriceReferenceContribution(false)
        setPriceReferenceContext({
          lot: lotById.get(parsed.data.sale.lot_id) ?? selectedLot,
          sale: parsed.data.sale,
        })
      }
    } catch {
      setError("Nao foi possivel conectar a API de vendas.")
      toast.error("Nao foi possivel conectar a API de vendas.")
    } finally {
      setIsPending(false)
    }
  }

  function handleUndoDialogOpenChange(open: boolean) {
    if (open || isUndoingSale) {
      return
    }

    setSaleToUndo(null)
  }

  async function handleUndoSale() {
    if (saleToUndo === null) {
      return
    }

    setIsUndoingSale(true)

    try {
      const response = await fetch("/api/lot-sales", {
        body: JSON.stringify({ sale_id: saleToUndo.sale.id }),
        headers: { "Content-Type": "application/json" },
        method: "DELETE",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        toast.error(
          apiErrorMessage(body, "Nao foi possivel desfazer a venda.")
        )
        return
      }

      const parsed = lotSaleMutationResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error("A API retornou uma venda em formato inesperado.")
        return
      }

      setLotSnapshots((current) =>
        current.map((lot) =>
          lot.id === parsed.data.lot.id ? parsed.data.lot : lot
        )
      )
      setSales((current) =>
        current.filter((sale) => sale.id !== parsed.data.sale.id)
      )

      if (priceReferenceContext?.sale.id === parsed.data.sale.id) {
        setPriceReferenceContext(null)
      }

      setSaleToUndo(null)
      toast.success("Venda desfeita com sucesso.")
    } catch {
      toast.error("Nao foi possivel conectar a API de vendas.")
    } finally {
      setIsUndoingSale(false)
    }
  }

  function closePriceReferenceContribution() {
    if (shouldSkipPriceReferenceContribution) {
      suppressPriceReferenceContribution()
    }

    setPriceReferenceContext(null)
    setShouldSkipPriceReferenceContribution(false)
  }

  function handlePriceReferenceOpenChange(open: boolean) {
    if (open) {
      return
    }

    if (!isContributingPriceReference) {
      closePriceReferenceContribution()
    }
  }

  async function handlePriceReferenceContribution() {
    if (priceReferenceContext === null) {
      return
    }

    setIsContributingPriceReference(true)

    try {
      const response = await fetch("/api/sale-price-references", {
        body: JSON.stringify({ sale_id: priceReferenceContext.sale.id }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        toast.error(
          apiErrorMessage(
            body,
            "Nao foi possivel salvar a referencia anonima de preco."
          )
        )
        return
      }

      const parsed = salePriceReferenceResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error(
          "A API retornou uma referencia de preco em formato inesperado."
        )
        return
      }

      setPriceReferences((current) => [parsed.data.reference, ...current])
      toast.success("Referencia anonima de preco registrada.")
      closePriceReferenceContribution()
    } catch {
      toast.error("Nao foi possivel conectar a API de referencias de preco.")
    } finally {
      setIsContributingPriceReference(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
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
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(totals.grossRevenue)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">base de calculo</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Funrural</CardTitle>
            <CardDescription>INSS + RAT + Senar</CardDescription>
            <CardAction>
              <PercentIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(totals.funruralAmount)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {totals.grossRevenue > 0
                ? `${formatNumber((totals.funruralAmount / totals.grossRevenue) * 100)}% da ROB`
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Receita liquida</CardTitle>
            <CardDescription>Apos Funrural e descontos</CardDescription>
            <CardAction>
              <HandshakeIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(totals.netRevenue)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {totals.grossRevenue > 0
                ? `${formatNumber((totals.netRevenue / totals.grossRevenue) * 100)}% da ROB`
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>CPV</CardTitle>
            <CardDescription>Custo do produto vendido</CardDescription>
            <CardAction>
              <DatabaseIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(totals.costTotal)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {totals.grossRevenue > 0
                ? `${formatNumber((totals.costTotal / totals.grossRevenue) * 100)}% da ROB`
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Resultado liquido</CardTitle>
            <CardDescription>Receita liquida menos CPV</CardDescription>
            <CardAction>
              <TrendingUpIcon
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(totals.result)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {totals.grossRevenue > 0
                ? `${formatNumber((totals.result / totals.grossRevenue) * 100)}% da ROB`
                : "—"}
            </p>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(320px,440px)_1fr]">
        <div className="flex flex-col gap-5">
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
                      <FieldLabel htmlFor="sale-date">
                        Data da venda
                      </FieldLabel>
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
                    <span className="text-muted-foreground">
                      Arrobas por animal
                    </span>
                    <span className="font-medium">
                      {formatNumber(preview.arrobasPerAnimal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Arrobas totais
                    </span>
                    <span className="font-medium">
                      {formatNumber(preview.totalArrobas)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Receita bruta
                    </span>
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
                    <span className="text-muted-foreground">
                      Liquido previsto
                    </span>
                    <span className="font-medium">
                      {formatCurrency(preview.netRevenue)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Custo do lote
                    </span>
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

                <Button
                  disabled={isPending || !availableLots.length}
                  type="submit"
                >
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

          <Card>
            <CardHeader>
              <CardTitle>Referencias anonimas de @</CardTitle>
              <CardDescription>
                Precos compartilhados sem comprador, fazenda, lote ou usuario.
              </CardDescription>
              <CardAction>
                <DatabaseIcon
                  aria-hidden="true"
                  className="size-5 text-muted-foreground"
                />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {priceReferenceStats ? (
                <>
                  <div className="rounded-lg bg-muted/40 p-3">
                    <div className="text-xs text-muted-foreground">
                      Media recente
                    </div>
                    <div className="mt-1 text-2xl font-semibold">
                      {formatCurrency(priceReferenceStats.averagePrice)} / @
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {priceReferenceStats.count} referencias
                      {priceReferenceStats.latestMonth
                        ? `, ultimo registro em ${formatMonth(
                            priceReferenceStats.latestMonth
                          )}`
                        : ""}
                    </div>
                  </div>

                  <div className="flex flex-col divide-y text-sm">
                    {recentPriceReferences.map((reference) => (
                      <div
                        className="grid grid-cols-[1fr_auto] gap-3 py-3"
                        key={reference.id}
                      >
                        <div className="min-w-0">
                          <div className="font-medium">
                            {formatCurrency(reference.price_per_arroba)} / @
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatLotProfile(reference)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div>
                            {formatNumber(reference.average_weight_kg)} kg
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatMonth(reference.sale_month)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  As referencias aparecem aqui quando usuarios contribuem
                  anonimamente com o preco vendido por @.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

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
            <Table className="min-w-[1080px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Lote</TableHead>
                  <TableHead>Comprador</TableHead>
                  <TableHead className="text-right">Peso / arrobas</TableHead>
                  <TableHead className="text-right">Receita</TableHead>
                  <TableHead className="text-right">Encargos</TableHead>
                  <TableHead className="text-right">Liquido</TableHead>
                  <TableHead className="text-right">Resultado</TableHead>
                  <TableHead className="w-[120px] text-right">Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSaleRows.length ? (
                  filteredSaleRows.map(({ lot, quantitySold, sale, values }) => (
                    <TableRow key={sale.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium">
                            {lot?.name ?? "Lote removido"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatNumber(quantitySold)} cabecas -{" "}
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
                      <TableCell className="text-right">
                        <Button
                          aria-label={`Desfazer venda ${lot?.name ?? sale.buyer_name}`}
                          disabled={isUndoingSale}
                          onClick={() => setSaleToUndo({ lot, sale, values })}
                          size="sm"
                          title="Desfazer venda"
                          type="button"
                          variant="destructive"
                        >
                          <RotateCcwIcon data-icon="inline-start" />
                          Desfazer
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      className="h-28 text-center text-muted-foreground"
                      colSpan={8}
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

      <AlertDialog
        onOpenChange={handleUndoDialogOpenChange}
        open={saleToUndo !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <RotateCcwIcon aria-hidden="true" />
            </AlertDialogMedia>
            <AlertDialogTitle>Desfazer venda?</AlertDialogTitle>
            <AlertDialogDescription>
              A venda sera removida e o lote voltara a ficar disponivel para um
              novo registro. Os totais financeiros serao recalculados.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {saleToUndo && (
            <div className="grid gap-2 rounded-lg bg-muted/40 p-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Lote</span>
                <span className="text-right font-medium">
                  {saleToUndo.lot?.name ?? "Lote removido"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Comprador</span>
                <span className="text-right font-medium">
                  {saleToUndo.sale.buyer_name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Data</span>
                <span className="font-medium">
                  {formatDate(saleToUndo.sale.sale_date)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t pt-2">
                <span className="text-muted-foreground">Liquido</span>
                <span className="font-medium">
                  {formatCurrency(saleToUndo.values.netRevenue)}
                </span>
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUndoingSale}>
              Manter venda
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isUndoingSale}
              onClick={handleUndoSale}
              variant="destructive"
            >
              {isUndoingSale && <LoaderCircleIcon data-icon="inline-start" />}
              Desfazer venda
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        onOpenChange={handlePriceReferenceOpenChange}
        open={priceReferenceContext !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <Share2Icon aria-hidden="true" />
            </AlertDialogMedia>
            <AlertDialogTitle>
              Contribuir com referencia de preco?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Podemos salvar anonimamente o preco vendido por @ para alimentar
              referencias de outros usuarios. Comprador, fazenda, lote e sua
              conta nao entram nessa tabela.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <FieldGroup>
            {priceReferenceContext && (
              <div className="grid gap-2 rounded-lg bg-muted/40 p-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Preco por @</span>
                  <span className="font-medium">
                    {formatCurrency(
                      priceReferenceContext.sale.price_per_arroba
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Peso medio</span>
                  <span className="font-medium">
                    {formatNumber(
                      priceReferenceContext.sale.average_weight_kg
                    )}{" "}
                    kg
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Mes da venda</span>
                  <span className="font-medium">
                    {formatMonth(priceReferenceContext.sale.sale_date)}
                  </span>
                </div>
                {priceReferenceContext.lot && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Perfil</span>
                    <span className="text-right font-medium">
                      {formatLotProfile(priceReferenceContext.lot)}
                    </span>
                  </div>
                )}
              </div>
            )}

            <Field orientation="horizontal">
              <Checkbox
                checked={shouldSkipPriceReferenceContribution}
                id="price-reference-contribution-skip"
                onCheckedChange={setShouldSkipPriceReferenceContribution}
              />
              <FieldContent>
                <FieldLabel htmlFor="price-reference-contribution-skip">
                  Nao perguntar novamente
                </FieldLabel>
                <FieldDescription>
                  Esta escolha fica salva apenas neste navegador.
                </FieldDescription>
              </FieldContent>
            </Field>
          </FieldGroup>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isContributingPriceReference}>
              Nao contribuir
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isContributingPriceReference}
              onClick={handlePriceReferenceContribution}
            >
              {isContributingPriceReference && (
                <LoaderCircleIcon data-icon="inline-start" />
              )}
              Contribuir anonimamente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
