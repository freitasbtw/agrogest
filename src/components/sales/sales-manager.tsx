"use client"

import { useMemo, useState } from "react"
import {
  DatabaseIcon,
  GaugeIcon,
  HistoryIcon,
  LayoutListIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Share2Icon,
  Trash2Icon,
  UsersIcon,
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
import { Badge } from "@/components/ui/badge"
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
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
import { CurrencyInput } from "@/components/ui/currency-input"
import {
  SalesBreakEvenChart,
  type SalesBreakEvenChartItem,
} from "@/components/sales/sales-break-even-chart"
import { SelectField } from "@/components/shared/select-field"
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
  Animal,
  AnimalLot,
  ExpenseAllocation,
  LotSale,
  SalePriceReference,
} from "@/lib/supabase/database.types"
import { cn } from "@/lib/utils"

type SalesManagerProps = {
  allocations: ExpenseAllocation[]
  canWrite?: boolean
  initialPriceReferences: SalePriceReference[]
  initialSales: LotSale[]
  initialSoldAnimals: Animal[]
  lots: AnimalLot[]
}

type SaleDraft = {
  average_live_weight_kg: string
  average_weight_kg: string
  buyer_name: string
  disclassification_discount: string
  lot_id: string
  price_per_arroba: string
  quantity_sold: string
  sale_date: string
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

type SaleAnimalRow = {
  animal: Animal | null
  buyerName: string
  id: string
  identifier: string
  index: number
  profile: string
  sale: LotSale
  values: SaleValues
}

type BreakEvenReference = {
  averagePrice: number
  averageWeightKg: number
  count: number
  latestMonth: string | null
  scope: "geral" | "perfil"
}

type BreakEvenLotRow = SalesBreakEvenChartItem & {
  accumulatedCost: number
  costToRecover: number
  estimatedArrobas: number
  estimatedWeightKg: number
  lot: AnimalLot
  marketMargin: number | null
  reference: BreakEvenReference | null
}

const noLotValue = "selecione-lote"
const priceReferenceContributionSuppressedKey =
  "agrogest:price-reference-contribution-suppressed"

const emptyDraft: SaleDraft = {
  average_live_weight_kg: "",
  average_weight_kg: "",
  buyer_name: "",
  disclassification_discount: "0",
  lot_id: noLotValue,
  price_per_arroba: "",
  quantity_sold: "",
  sale_date: "",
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

function formatAnimalIdentifier(animal: Animal): string {
  return animal.dia ?? animal.tag
}

function numberFromDraft(value: string): number {
  return Number(value || 0)
}

function optionalNumberFromDraft(value: string): number | undefined {
  const trimmed = value.trim()

  return trimmed ? Number(trimmed) : undefined
}

function integerFromDraft(value: string): number {
  return Number.parseInt(value || "0", 10)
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

function calculateSoldCostShare(
  lot: AnimalLot | null,
  allocatedExpenses: number,
  quantitySold: number
): number {
  if (!lot || lot.initial_quantity <= 0 || quantitySold <= 0) {
    return 0
  }

  const lotCost = lot.initial_cost + allocatedExpenses

  return lotCost * (quantitySold / lot.initial_quantity)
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
  const costTotal = calculateSoldCostShare(
    lot,
    allocatedExpenses,
    saleQuantity
  )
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

function lotReferenceKey(
  value: Pick<AnimalLot | SalePriceReference, "age_range" | "sex" | "species">
): string {
  return `${value.species}:${value.sex}:${value.age_range}`
}

function buildBreakEvenReference(
  references: SalePriceReference[],
  scope: BreakEvenReference["scope"]
): BreakEvenReference | null {
  if (references.length === 0) {
    return null
  }

  const totals = references.reduce(
    (current, reference) => ({
      latestMonth:
        current.latestMonth === null ||
        reference.sale_month > current.latestMonth
          ? reference.sale_month
          : current.latestMonth,
      price: current.price + reference.price_per_arroba,
      weight: current.weight + reference.average_weight_kg,
    }),
    { latestMonth: null as string | null, price: 0, weight: 0 }
  )

  return {
    averagePrice: totals.price / references.length,
    averageWeightKg: totals.weight / references.length,
    count: references.length,
    latestMonth: totals.latestMonth,
    scope,
  }
}

function calculateSaleNetRevenue(sale: LotSale, quantitySold: number): number {
  const grossRevenue =
    ((quantitySold * sale.average_weight_kg) / 15) * sale.price_per_arroba

  return (
    grossRevenue -
    grossRevenue * funruralRates.total -
    sale.disclassification_discount
  )
}

function saleLiveWeightKg(sale: LotSale): number | null {
  return (sale as { average_live_weight_kg?: number | null })
    .average_live_weight_kg ?? null
}

function draftFromSale(
  sale: LotSale,
  quantitySold = getSaleQuantity(sale, null)
): SaleDraft {
  const liveWeightKg = saleLiveWeightKg(sale)

  return {
    average_live_weight_kg:
      liveWeightKg === null ? "" : String(liveWeightKg),
    average_weight_kg: String(sale.average_weight_kg),
    buyer_name: sale.buyer_name,
    disclassification_discount: String(sale.disclassification_discount),
    lot_id: sale.lot_id,
    price_per_arroba: String(sale.price_per_arroba),
    quantity_sold: String(quantitySold),
    sale_date: sale.sale_date,
  }
}

function referenceScopeLabel(reference: BreakEvenReference): string {
  return reference.scope === "perfil" ? "perfil do lote" : "media geral"
}

export function SalesManager({
  allocations,
  canWrite = true,
  initialPriceReferences,
  initialSales,
  initialSoldAnimals,
  lots,
}: SalesManagerProps) {
  const [draft, setDraft] = useState<SaleDraft>(emptyDraft)
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [isUpdatingSale, setIsUpdatingSale] = useState(false)
  const [isUndoingSale, setIsUndoingSale] = useState(false)
  const [isContributingPriceReference, setIsContributingPriceReference] =
    useState(false)
  const [priceReferenceContext, setPriceReferenceContext] = useState<{
    lot: AnimalLot | null
    sale: LotSale
  } | null>(null)
  const [priceReferences, setPriceReferences] = useState(initialPriceReferences)
  const [soldAnimals] = useState(initialSoldAnimals)
  const [lotSnapshots, setLotSnapshots] = useState(lots)
  const [sales, setSales] = useState(initialSales)
  const [saleSearch, setSaleSearch] = useState("")
  const [saleToUndo, setSaleToUndo] = useState<{
    lot: AnimalLot | null
    sale: LotSale
    values: SaleValues
  } | null>(null)
  const [saleToEdit, setSaleToEdit] = useState<{
    lot: AnimalLot | null
    quantitySold: number
    sale: LotSale
  } | null>(null)
  const [editDraft, setEditDraft] = useState<SaleDraft>(emptyDraft)
  const [editError, setEditError] = useState<string | null>(null)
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

  const availableLots = useMemo(
    () => lotSnapshots.filter((lot) => lot.quantity > 0),
    [lotSnapshots]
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
  const selectedQuantity = integerFromDraft(draft.quantity_sold)
  const preview = calculateSaleValues({
    allocatedExpenses: selectedAllocatedExpenses,
    averageWeightKg: numberFromDraft(draft.average_weight_kg),
    disclassificationDiscount: numberFromDraft(draft.disclassification_discount),
    lot: selectedLot,
    pricePerArroba: numberFromDraft(draft.price_per_arroba),
    quantity: selectedQuantity,
  })

  const soldAnimalsBySaleId = useMemo(() => {
    const grouped = new Map<string, Animal[]>()
    const legacyByLotAndDate = new Map<string, Animal[]>()

    soldAnimals.forEach((animal) => {
      const reason = animal.exit_reason ?? ""

      if (reason.startsWith("Venda do lote:")) {
        const saleId = reason.slice("Venda do lote:".length)
        const current = grouped.get(saleId) ?? []
        current.push(animal)
        grouped.set(saleId, current)
        return
      }

      if (reason === "Venda do lote" && animal.lot_id && animal.exit_date) {
        const key = `${animal.lot_id}__${animal.exit_date}`
        const current = legacyByLotAndDate.get(key) ?? []
        current.push(animal)
        legacyByLotAndDate.set(key, current)
      }
    })

    sales.forEach((sale) => {
      if (grouped.has(sale.id)) {
        return
      }

      const legacyAnimals =
        legacyByLotAndDate.get(`${sale.lot_id}__${sale.sale_date}`) ?? []

      if (legacyAnimals.length > 0) {
        grouped.set(
          sale.id,
          legacyAnimals.slice(0, getSaleQuantity(sale, lotById.get(sale.lot_id) ?? null))
        )
      }
    })

    grouped.forEach((animals) => {
      animals.sort(
        (a, b) =>
          formatAnimalIdentifier(a).localeCompare(formatAnimalIdentifier(b)) ||
          a.id.localeCompare(b.id)
      )
    })

    return grouped
  }, [lotById, sales, soldAnimals])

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

  const saleLotRows = useMemo(() => {
    const grouped = new Map<
      string,
      {
        buyerNames: Set<string>
        lastSaleDate: string
        lot: AnimalLot | null
        lotId: string
        quantitySold: number
        saleCount: number
        values: SaleValues
      }
    >()

    saleRows.forEach(({ lot, quantitySold, sale, values }) => {
      const current = grouped.get(sale.lot_id) ?? {
        buyerNames: new Set<string>(),
        lastSaleDate: sale.sale_date,
        lot,
        lotId: sale.lot_id,
        quantitySold: 0,
        saleCount: 0,
        values: {
          arrobasPerAnimal: 0,
          costTotal: 0,
          disclassificationDiscount: 0,
          funruralAmount: 0,
          grossRevenue: 0,
          inssAmount: 0,
          netRevenue: 0,
          ratAmount: 0,
          result: 0,
          senarAmount: 0,
          totalArrobas: 0,
        },
      }

      current.buyerNames.add(sale.buyer_name)
      current.lastSaleDate =
        sale.sale_date > current.lastSaleDate
          ? sale.sale_date
          : current.lastSaleDate
      current.lot = current.lot ?? lot
      current.quantitySold += quantitySold
      current.saleCount += 1
      current.values = {
        arrobasPerAnimal: 0,
        costTotal: current.values.costTotal + values.costTotal,
        disclassificationDiscount:
          current.values.disclassificationDiscount +
          values.disclassificationDiscount,
        funruralAmount: current.values.funruralAmount + values.funruralAmount,
        grossRevenue: current.values.grossRevenue + values.grossRevenue,
        inssAmount: current.values.inssAmount + values.inssAmount,
        netRevenue: current.values.netRevenue + values.netRevenue,
        ratAmount: current.values.ratAmount + values.ratAmount,
        result: current.values.result + values.result,
        senarAmount: current.values.senarAmount + values.senarAmount,
        totalArrobas: current.values.totalArrobas + values.totalArrobas,
      }
      grouped.set(sale.lot_id, current)
    })

    return Array.from(grouped.values()).sort((a, b) =>
      b.lastSaleDate.localeCompare(a.lastSaleDate)
    )
  }, [saleRows])

  const filteredSaleLotRows = useMemo(() => {
    const term = saleSearch.trim().toLowerCase()

    if (!term) {
      return saleLotRows
    }

    return saleLotRows.filter((row) => {
      const lotName = row.lot?.name ?? ""
      const buyerNames = Array.from(row.buyerNames).join(" ")

      return (
        lotName.toLowerCase().includes(term) ||
        buyerNames.toLowerCase().includes(term)
      )
    })
  }, [saleLotRows, saleSearch])

  const saleAnimalRows = useMemo(() => {
    return saleRows.flatMap(({ lot, quantitySold, sale }) => {
      const soldSaleAnimals = soldAnimalsBySaleId.get(sale.id) ?? []
      const missingCount = Math.max(0, quantitySold - soldSaleAnimals.length)
      const rows: SaleAnimalRow[] = soldSaleAnimals.map((animal, index) => ({
        animal,
        buyerName: sale.buyer_name,
        id: animal.id,
        identifier: formatAnimalIdentifier(animal),
        index: index + 1,
        profile: lot ? formatLotProfile(lot) : "Perfil removido",
        sale,
        values: calculateSaleValues({
          allocatedExpenses: lot
            ? allocatedAmountByLotId.get(lot.id) ?? 0
            : 0,
          averageWeightKg: sale.average_weight_kg,
          disclassificationDiscount:
            sale.disclassification_discount / Math.max(1, quantitySold),
          lot,
          pricePerArroba: sale.price_per_arroba,
          quantity: 1,
        }),
      }))

      for (let index = 0; index < missingCount; index += 1) {
        rows.push({
          animal: null,
          buyerName: sale.buyer_name,
          id: `${sale.id}__animal-${soldSaleAnimals.length + index + 1}`,
          identifier: `Animal vendido ${soldSaleAnimals.length + index + 1}`,
          index: soldSaleAnimals.length + index + 1,
          profile: lot ? formatLotProfile(lot) : "Perfil removido",
          sale,
          values: calculateSaleValues({
            allocatedExpenses: lot
              ? allocatedAmountByLotId.get(lot.id) ?? 0
              : 0,
            averageWeightKg: sale.average_weight_kg,
            disclassificationDiscount:
              sale.disclassification_discount / Math.max(1, quantitySold),
            lot,
            pricePerArroba: sale.price_per_arroba,
            quantity: 1,
          }),
        })
      }

      return rows
    }).sort((a, b) =>
      b.sale.sale_date.localeCompare(a.sale.sale_date) ||
      a.identifier.localeCompare(b.identifier)
    )
  }, [allocatedAmountByLotId, saleRows, soldAnimalsBySaleId])

  const filteredSaleAnimalRows = useMemo(() => {
    const term = saleSearch.trim().toLowerCase()

    if (!term) {
      return saleAnimalRows
    }

    return saleAnimalRows.filter(
      (row) =>
        row.identifier.toLowerCase().includes(term) ||
        row.profile.toLowerCase().includes(term) ||
        row.buyerName.toLowerCase().includes(term)
    )
  }, [saleAnimalRows, saleSearch])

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

  const breakEvenReferencesByProfile = useMemo(() => {
    const grouped = new Map<string, SalePriceReference[]>()

    priceReferences.forEach((reference) => {
      const key = lotReferenceKey(reference)
      const current = grouped.get(key) ?? []
      current.push(reference)
      grouped.set(key, current)
    })

    return new Map(
      Array.from(grouped, ([key, references]) => [
        key,
        buildBreakEvenReference(references, "perfil"),
      ])
    )
  }, [priceReferences])

  const globalBreakEvenReference = useMemo(
    () => buildBreakEvenReference(priceReferences, "geral"),
    [priceReferences]
  )

  const breakEvenRows = useMemo<BreakEvenLotRow[]>(() => {
    const netRevenueByLotId = new Map<string, number>()

    sales.forEach((sale) => {
      const lot = lotById.get(sale.lot_id) ?? null
      const quantitySold = getSaleQuantity(sale, lot)

      netRevenueByLotId.set(
        sale.lot_id,
        (netRevenueByLotId.get(sale.lot_id) ?? 0) +
          calculateSaleNetRevenue(sale, quantitySold)
      )
    })

    return availableLots
      .map((lot) => {
        const accumulatedCost =
          lot.initial_cost + (allocatedAmountByLotId.get(lot.id) ?? 0)
        const realizedNetRevenue = netRevenueByLotId.get(lot.id) ?? 0
        const costToRecover = Math.max(0, accumulatedCost - realizedNetRevenue)
        const profileReference =
          breakEvenReferencesByProfile.get(lotReferenceKey(lot)) ?? null
        const reference = profileReference ?? globalBreakEvenReference
        const estimatedWeightKg = reference?.averageWeightKg ?? lot.entry_weight_kg
        const estimatedArrobas = (lot.quantity * estimatedWeightKg) / 15
        const breakEvenPrice =
          estimatedArrobas > 0
            ? costToRecover / (estimatedArrobas * (1 - funruralRates.total))
            : 0
        const marketPrice = reference?.averagePrice ?? null
        const marketMargin =
          marketPrice === null ? null : marketPrice - breakEvenPrice

        return {
          accumulatedCost,
          breakEvenPrice,
          costToRecover,
          estimatedArrobas,
          estimatedWeightKg,
          lot,
          marketMargin,
          marketPrice,
          name: lot.name,
          reference,
        }
      })
      .sort((a, b) => {
        const aBelowMarket = a.marketMargin !== null && a.marketMargin < 0
        const bBelowMarket = b.marketMargin !== null && b.marketMargin < 0

        if (aBelowMarket !== bBelowMarket) {
          return aBelowMarket ? -1 : 1
        }

        if (a.marketMargin !== null && b.marketMargin !== null) {
          return a.marketMargin - b.marketMargin
        }

        return b.breakEvenPrice - a.breakEvenPrice
      })
  }, [
    allocatedAmountByLotId,
    availableLots,
    breakEvenReferencesByProfile,
    globalBreakEvenReference,
    lotById,
    sales,
  ])

  const selectedBreakEvenRow = useMemo(
    () =>
      draft.lot_id !== noLotValue
        ? breakEvenRows.find((row) => row.lot.id === draft.lot_id) ?? null
        : null,
    [breakEvenRows, draft.lot_id]
  )

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (draft.lot_id === noLotValue) {
      setError("Selecione um lote para registrar a venda.")
      return
    }

    if (!selectedLot) {
      setError("Lote selecionado nao encontrado.")
      return
    }

    const quantitySold = integerFromDraft(draft.quantity_sold)

    if (!Number.isInteger(quantitySold) || quantitySold <= 0) {
      setError("Informe uma quantidade vendida maior que zero.")
      return
    }

    if (quantitySold > selectedLot.quantity) {
      setError(
        `O lote selecionado possui apenas ${formatNumber(
          selectedLot.quantity
        )} cabecas disponiveis.`
      )
      return
    }

    setIsPending(true)

    const payload = {
      average_live_weight_kg: optionalNumberFromDraft(draft.average_live_weight_kg),
      average_weight_kg: Number(draft.average_weight_kg),
      buyer_name: draft.buyer_name,
      disclassification_discount: Number(draft.disclassification_discount || 0),
      lot_id: draft.lot_id,
      price_per_arroba: Number(draft.price_per_arroba),
      quantity_sold: quantitySold,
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
        const message = apiErrorMessage(body, "Não foi possível registrar a venda.")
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
      setError("Não foi possível conectar a API de vendas.")
      toast.error("Não foi possível conectar a API de vendas.")
    } finally {
      setIsPending(false)
    }
  }

  function startEditSale(input: {
    lot: AnimalLot | null
    quantitySold: number
    sale: LotSale
  }) {
    setSaleToEdit(input)
    setEditDraft(draftFromSale(input.sale, input.quantitySold))
    setEditError(null)
  }

  function handleEditDialogOpenChange(open: boolean) {
    if (open || isUpdatingSale) {
      return
    }

    setSaleToEdit(null)
    setEditDraft(emptyDraft)
    setEditError(null)
  }

  async function handleUpdateSale(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (saleToEdit === null) {
      return
    }

    setEditError(null)

    const quantitySold = integerFromDraft(editDraft.quantity_sold)
    const availableQuantity =
      (saleToEdit.lot?.quantity ?? 0) + saleToEdit.quantitySold

    if (!Number.isInteger(quantitySold) || quantitySold <= 0) {
      setEditError("Informe uma quantidade vendida maior que zero.")
      return
    }

    if (quantitySold > availableQuantity) {
      setEditError(
        `O lote possui apenas ${formatNumber(
          availableQuantity
        )} cabecas disponiveis para este ajuste.`
      )
      return
    }

    setIsUpdatingSale(true)

    const liveWeight = optionalNumberFromDraft(editDraft.average_live_weight_kg)
    const payload = {
      average_live_weight_kg: liveWeight ?? null,
      average_weight_kg: Number(editDraft.average_weight_kg),
      buyer_name: editDraft.buyer_name,
      disclassification_discount: Number(
        editDraft.disclassification_discount || 0
      ),
      price_per_arroba: Number(editDraft.price_per_arroba),
      quantity_sold: quantitySold,
      sale_date: editDraft.sale_date,
      sale_id: saleToEdit.sale.id,
    }

    try {
      const response = await fetch("/api/lot-sales", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      })
      const body = await readResponseJson(response)

      if (!response.ok) {
        const message = apiErrorMessage(body, "Nao foi possivel atualizar a venda.")
        setEditError(message)
        toast.error(message)
        return
      }

      const parsed = lotSaleMutationResponseSchema.safeParse(body)

      if (!parsed.success) {
        setEditError("A API retornou uma venda em formato inesperado.")
        toast.error("A API retornou uma venda em formato inesperado.")
        return
      }

      setLotSnapshots((current) =>
        current.map((lot) =>
          lot.id === parsed.data.lot.id ? parsed.data.lot : lot
        )
      )
      setSales((current) =>
        current.map((sale) =>
          sale.id === parsed.data.sale.id ? parsed.data.sale : sale
        )
      )

      if (priceReferenceContext?.sale.id === parsed.data.sale.id) {
        setPriceReferenceContext((current) =>
          current === null ? null : { ...current, sale: parsed.data.sale }
        )
      }

      setSaleToEdit(null)
      setEditDraft(emptyDraft)
      toast.success("Venda atualizada com sucesso.")
    } catch {
      setEditError("Nao foi possivel conectar a API de vendas.")
      toast.error("Nao foi possivel conectar a API de vendas.")
    } finally {
      setIsUpdatingSale(false)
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
          apiErrorMessage(body, "Não foi possível desfazer a venda.")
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
      toast.success("Venda excluida com sucesso.")
    } catch {
      toast.error("Não foi possível conectar a API de vendas.")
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
            "Não foi possível salvar a referência anônima de preço."
          )
        )
        return
      }

      const parsed = salePriceReferenceResponseSchema.safeParse(body)

      if (!parsed.success) {
        toast.error(
          "A API retornou uma referência de preço em formato inesperado."
        )
        return
      }

      setPriceReferences((current) => [parsed.data.reference, ...current])
      toast.success("Referência anônima de preço registrada.")
      closePriceReferenceContribution()
    } catch {
      toast.error("Não foi possível conectar a API de referências de preço.")
    } finally {
      setIsContributingPriceReference(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Preço mínimo de venda por lote</CardTitle>
          <CardDescription>
            Break-even por @ com custo acumulado, saldo atual e arrobas estimadas.
          </CardDescription>
          <CardAction>
            <GaugeIcon
              aria-hidden="true"
              className="size-5 text-muted-foreground"
            />
          </CardAction>
        </CardHeader>
        <CardContent className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(280px,420px)]">
          {breakEvenRows.length ? (
            <>
              <div className="min-w-0">
                <SalesBreakEvenChart data={breakEvenRows} />
              </div>
              <div className="flex max-h-[22rem] flex-col gap-3 overflow-y-auto pr-1">
                {breakEvenRows.map((row) => {
                  const isMarketBelow =
                    row.marketMargin !== null && row.marketMargin < 0
                  const status =
                    row.costToRecover <= 0
                      ? { label: "BE coberto", variant: "secondary" as const }
                      : row.marketMargin === null
                        ? { label: "Sem referencia", variant: "outline" as const }
                        : isMarketBelow
                          ? {
                              label: "Mercado abaixo",
                              variant: "destructive" as const,
                            }
                          : { label: "Acima do BE", variant: "secondary" as const }

                  return (
                    <div
                      className={cn(
                        "rounded-lg border bg-muted/20 p-3",
                        isMarketBelow && "border-destructive/50 bg-destructive/5"
                      )}
                      key={row.lot.id}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate font-medium">
                            {row.lot.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {animalSpeciesLabels[row.lot.species]} -{" "}
                            {formatNumber(row.lot.quantity)} cabecas
                          </div>
                        </div>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div>
                          <div className="text-xs text-muted-foreground">
                            Preco minimo
                          </div>
                          <div className="font-semibold tabular-nums">
                            {formatCurrency(row.breakEvenPrice)} / @
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground">
                            Mercado
                          </div>
                          <div className="font-semibold tabular-nums">
                            {row.marketPrice === null
                              ? "Sem referencia"
                              : `${formatCurrency(row.marketPrice)} / @`}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground">
                            Custo acumulado
                          </div>
                          <div className="text-sm font-medium tabular-nums">
                            {formatCurrency(row.accumulatedCost)}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground">
                            Arrobas estimadas
                          </div>
                          <div className="text-sm font-medium tabular-nums">
                            {formatNumber(row.estimatedArrobas)} @
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          A recuperar: {formatCurrency(row.costToRecover)}
                        </span>
                        <span>
                          Peso est.: {formatNumber(row.estimatedWeightKg)} kg
                        </span>
                        {row.reference && (
                          <span>
                            Ref. {referenceScopeLabel(row.reference)} (
                            {row.reference.count})
                            {row.reference.latestMonth
                              ? ` - ${formatMonth(row.reference.latestMonth)}`
                              : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="col-span-full rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              Cadastre um lote com saldo para calcular o preco minimo de venda.
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(320px,440px)_1fr]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Registrar venda do lote</CardTitle>
              <CardDescription>
                Informe quantidade, peso morto para a arroba, peso vivo para GMD,
                comprador e desconto manual.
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
                    onValueChange={(value) => {
                      const nextLot = lotById.get(value) ?? null

                      setDraft((current) => ({
                        ...current,
                        lot_id: value,
                        quantity_sold: nextLot ? String(nextLot.quantity) : "",
                      }))
                    }}
                    value={draft.lot_id}
                  />
                  <Field>
                    <FieldLabel htmlFor="sale-quantity">
                      Quantidade vendida
                    </FieldLabel>
                    <Input
                      disabled={!selectedLot}
                      id="sale-quantity"
                      max={selectedLot?.quantity ?? undefined}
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
                      Saldo disponivel:{" "}
                      {formatNumber(selectedLot?.quantity ?? 0)} cabecas.
                    </FieldDescription>
                  </Field>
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
                        Peso morto medio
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
                      <FieldDescription>
                        Usado no calculo de arrobas e receita da venda.
                      </FieldDescription>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="sale-live-weight">
                        Peso vivo medio
                      </FieldLabel>
                      <Input
                        id="sale-live-weight"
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
                      <FieldDescription>
                        Opcional. Usado para GMD real vs meta.
                      </FieldDescription>
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="sale-arroba-price">
                        Preco da arroba
                      </FieldLabel>
                      <CurrencyInput
                        id="sale-arroba-price"
                        onChange={(value) =>
                          setDraft((current) => ({
                            ...current,
                            price_per_arroba: value,
                          }))
                        }
                        placeholder="R$ 0,00"
                        required
                        value={draft.price_per_arroba}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="sale-discount">
                        Desconto por desclassificacao
                      </FieldLabel>
                      <CurrencyInput
                        id="sale-discount"
                        onChange={(value) =>
                          setDraft((current) => ({
                            ...current,
                            disclassification_discount: value,
                          }))
                        }
                        placeholder="R$ 0,00"
                        value={draft.disclassification_discount}
                      />
                    </Field>
                  </div>
                </FieldGroup>

                <div className="grid gap-2 rounded-lg bg-muted/40 p-3 text-sm">
                  {selectedBreakEvenRow && (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">
                          Preco minimo do lote
                        </span>
                        <span className="font-medium">
                          {formatCurrency(
                            selectedBreakEvenRow.breakEvenPrice
                          )}{" "}
                          / @
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">
                          Referencia de mercado
                        </span>
                        <span className="font-medium">
                          {selectedBreakEvenRow.marketPrice === null
                            ? "Sem referencia"
                            : `${formatCurrency(
                                selectedBreakEvenRow.marketPrice
                              )} / @`}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Cabecas vendidas
                    </span>
                    <span className="font-medium">
                      {formatNumber(selectedQuantity)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Saldo apos venda
                    </span>
                    <span className="font-medium">
                      {formatNumber(
                        Math.max(
                          0,
                          (selectedLot?.quantity ?? 0) - selectedQuantity
                        )
                      )}
                    </span>
                  </div>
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
                      CPV proporcional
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
                  disabled={
                    !canWrite ||
                    isPending ||
                    !availableLots.length ||
                    !selectedLot ||
                    selectedQuantity <= 0
                  }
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
                Preços compartilhados sem comprador, fazenda, lote ou usuário.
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
                            {formatNumber(reference.average_weight_kg)} kg morto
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
              Consolide vendas por lote, por animal ou consulte o historico completo.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="relative max-w-xs">
              <SearchIcon aria-hidden="true" className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                className="pl-8"
                onChange={(e) => setSaleSearch(e.target.value)}
                placeholder="Buscar por lote, animal ou comprador..."
                type="search"
                value={saleSearch}
              />
            </div>
            <Tabs defaultValue="lote">
              <TabsList>
                <TabsTrigger value="lote">
                  <LayoutListIcon data-icon="inline-start" />
                  Por lote
                  {saleLotRows.length > 0 && (
                    <Badge className="ml-1" variant="secondary">
                      {saleLotRows.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="animal">
                  <UsersIcon data-icon="inline-start" />
                  Por animal
                  {saleAnimalRows.length > 0 && (
                    <Badge className="ml-1" variant="secondary">
                      {saleAnimalRows.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="historico">
                  <HistoryIcon data-icon="inline-start" />
                  Historico
                  {saleRows.length > 0 && (
                    <Badge className="ml-1" variant="secondary">
                      {saleRows.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="lote">
                <div className="overflow-x-auto">
                  <Table className="min-w-[980px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lote</TableHead>
                        <TableHead>Compradores</TableHead>
                        <TableHead className="text-right">
                          Cabecas vendidas
                        </TableHead>
                        <TableHead className="text-right">Receita</TableHead>
                        <TableHead className="text-right">Liquido</TableHead>
                        <TableHead className="text-right">Resultado</TableHead>
                        <TableHead className="text-right">Saldo atual</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSaleLotRows.length ? (
                        filteredSaleLotRows.map((row) => {
                          const buyerCount = row.buyerNames.size

                          return (
                            <TableRow key={row.lotId}>
                              <TableCell>
                                <div className="flex flex-col gap-1">
                                  <span className="font-medium">
                                    {row.lot?.name ?? "Lote removido"}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    Ultima venda em{" "}
                                    {formatDate(row.lastSaleDate)}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                {buyerCount === 1
                                  ? Array.from(row.buyerNames)[0]
                                  : `${buyerCount} compradores`}
                                <span className="ml-2 text-xs text-muted-foreground">
                                  ({row.saleCount} vendas)
                                </span>
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(row.quantitySold)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatCurrency(row.values.grossRevenue)}
                              </TableCell>
                              <TableCell className="text-right font-medium">
                                {formatCurrency(row.values.netRevenue)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatCurrency(row.values.result)}
                              </TableCell>
                              <TableCell className="text-right">
                                {row.lot
                                  ? formatNumber(row.lot.quantity)
                                  : "Lote removido"}
                              </TableCell>
                            </TableRow>
                          )
                        })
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
                </div>
              </TabsContent>

              <TabsContent value="animal">
                <div className="overflow-x-auto">
                  <Table className="min-w-[900px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Animal</TableHead>
                        <TableHead>Perfil</TableHead>
                        <TableHead>Comprador</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead className="text-right">
                          Peso morto / vivo
                        </TableHead>
                        <TableHead className="text-right">Receita</TableHead>
                        <TableHead className="text-right">Liquido</TableHead>
                        <TableHead className="text-right">Resultado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSaleAnimalRows.length ? (
                        filteredSaleAnimalRows.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <span className="font-medium">
                                  {row.identifier}
                                </span>
                                {row.animal?.tag &&
                                  row.animal.tag !== row.identifier && (
                                    <span className="text-xs text-muted-foreground">
                                      {row.animal.tag}
                                    </span>
                                  )}
                              </div>
                            </TableCell>
                            <TableCell>{row.profile}</TableCell>
                            <TableCell>{row.buyerName}</TableCell>
                            <TableCell>{formatDate(row.sale.sale_date)}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex flex-col gap-1">
                                <span>
                                  Morto {formatNumber(row.sale.average_weight_kg)} kg
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  Vivo{" "}
                                  {saleLiveWeightKg(row.sale) === null
                                    ? "-"
                                    : `${formatNumber(saleLiveWeightKg(row.sale) ?? 0)} kg`}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {formatNumber(row.values.totalArrobas)} @
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(row.values.grossRevenue)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(row.values.netRevenue)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(row.values.result)}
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
                </div>
              </TabsContent>

              <TabsContent value="historico">
                <div className="overflow-x-auto">
                  <Table className="min-w-[1080px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lote</TableHead>
                        <TableHead>Comprador</TableHead>
                        <TableHead className="text-right">
                          Peso morto / vivo
                        </TableHead>
                        <TableHead className="text-right">Receita</TableHead>
                        <TableHead className="text-right">Encargos</TableHead>
                        <TableHead className="text-right">Liquido</TableHead>
                        <TableHead className="text-right">Resultado</TableHead>
                        <TableHead className="w-[120px] text-right">
                          Acoes
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSaleRows.length ? (
                        filteredSaleRows.map(
                          ({ lot, quantitySold, sale, values }) => (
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
                                  <span>
                                    Morto {formatNumber(sale.average_weight_kg)} kg
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    Vivo{" "}
                                    {saleLiveWeightKg(sale) === null
                                      ? "-"
                                      : `${formatNumber(saleLiveWeightKg(sale) ?? 0)} kg`}
                                  </span>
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
                                  <span>
                                    {formatCurrency(values.funruralAmount)}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    Desc.{" "}
                                    {formatCurrency(
                                      values.disclassificationDiscount
                                    )}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right font-medium">
                                {formatCurrency(values.netRevenue)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatCurrency(values.result)}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    aria-label={`Editar venda ${
                                      lot?.name ?? sale.buyer_name
                                    }`}
                                    disabled={isUpdatingSale || isUndoingSale}
                                    onClick={() =>
                                      startEditSale({ lot, quantitySold, sale })
                                    }
                                    size="icon"
                                    title="Editar"
                                    type="button"
                                    variant="ghost"
                                  >
                                    <PencilIcon aria-hidden="true" className="size-4" />
                                  </Button>
                                  <Button
                                    aria-label={`Excluir venda ${
                                      lot?.name ?? sale.buyer_name
                                    }`}
                                    disabled={isUpdatingSale || isUndoingSale}
                                    onClick={() =>
                                      setSaleToUndo({ lot, sale, values })
                                    }
                                    size="icon"
                                    title="Excluir"
                                    type="button"
                                    variant="ghost"
                                  >
                                    <Trash2Icon
                                      aria-hidden="true"
                                      className="size-4 text-destructive"
                                    />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        )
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
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <Dialog
        onOpenChange={handleEditDialogOpenChange}
        open={saleToEdit !== null}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar venda registrada</DialogTitle>
            <DialogDescription>
              Ajuste os dados da venda. Se alterar a quantidade, o saldo do lote
              sera recalculado automaticamente.
            </DialogDescription>
          </DialogHeader>

          <form className="flex flex-col gap-5" onSubmit={handleUpdateSale}>
            {editError && (
              <Alert variant="destructive">
                <AlertTitle>Erro na venda</AlertTitle>
                <AlertDescription>{editError}</AlertDescription>
              </Alert>
            )}

            {saleToEdit && (
              <div className="rounded-lg bg-muted/40 p-3 text-sm">
                <span className="text-muted-foreground">Lote</span>
                <p className="font-medium">
                  {saleToEdit.lot?.name ?? "Lote removido"}
                </p>
              </div>
            )}

            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="edit-sale-quantity">
                    Quantidade vendida
                  </FieldLabel>
                  <Input
                    disabled={!saleToEdit?.lot}
                    id="edit-sale-quantity"
                    max={
                      saleToEdit?.lot
                        ? saleToEdit.lot.quantity + saleToEdit.quantitySold
                        : saleToEdit?.quantitySold
                    }
                    min="1"
                    onChange={(event) =>
                      setEditDraft((current) => ({
                        ...current,
                        quantity_sold: event.target.value,
                      }))
                    }
                    required
                    step="1"
                    type="number"
                    value={editDraft.quantity_sold}
                  />
                  <FieldDescription>
                    Disponivel para ajuste:{" "}
                    {formatNumber(
                      saleToEdit?.lot
                        ? saleToEdit.lot.quantity + saleToEdit.quantitySold
                        : saleToEdit?.quantitySold ?? 0
                    )}{" "}
                    cabecas.
                  </FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-sale-date">Data da venda</FieldLabel>
                  <Input
                    id="edit-sale-date"
                    onChange={(event) =>
                      setEditDraft((current) => ({
                        ...current,
                        sale_date: event.target.value,
                      }))
                    }
                    required
                    type="date"
                    value={editDraft.sale_date}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="edit-sale-buyer">Comprador</FieldLabel>
                <Input
                  id="edit-sale-buyer"
                  maxLength={160}
                  onChange={(event) =>
                    setEditDraft((current) => ({
                      ...current,
                      buyer_name: event.target.value,
                    }))
                  }
                  required
                  value={editDraft.buyer_name}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="edit-sale-average-weight">
                    Peso morto medio
                  </FieldLabel>
                  <Input
                    id="edit-sale-average-weight"
                    min="0.01"
                    onChange={(event) =>
                      setEditDraft((current) => ({
                        ...current,
                        average_weight_kg: event.target.value,
                      }))
                    }
                    required
                    step="0.01"
                    type="number"
                    value={editDraft.average_weight_kg}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-sale-live-weight">
                    Peso vivo medio
                  </FieldLabel>
                  <Input
                    id="edit-sale-live-weight"
                    min="0.01"
                    onChange={(event) =>
                      setEditDraft((current) => ({
                        ...current,
                        average_live_weight_kg: event.target.value,
                      }))
                    }
                    step="0.01"
                    type="number"
                    value={editDraft.average_live_weight_kg}
                  />
                  <FieldDescription>
                    Usado para calcular GMD real. Deixe vazio se nao souber.
                  </FieldDescription>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="edit-sale-arroba-price">
                    Preco da arroba
                  </FieldLabel>
                  <CurrencyInput
                    id="edit-sale-arroba-price"
                    onChange={(value) =>
                      setEditDraft((current) => ({
                        ...current,
                        price_per_arroba: value,
                      }))
                    }
                    placeholder="R$ 0,00"
                    required
                    value={editDraft.price_per_arroba}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-sale-discount">
                    Desconto por desclassificacao
                  </FieldLabel>
                  <CurrencyInput
                    id="edit-sale-discount"
                    onChange={(value) =>
                      setEditDraft((current) => ({
                        ...current,
                        disclassification_discount: value,
                      }))
                    }
                    placeholder="R$ 0,00"
                    value={editDraft.disclassification_discount}
                  />
                </Field>
              </div>
            </FieldGroup>

            <DialogFooter>
              <DialogClose disabled={isUpdatingSale} type="button" variant="ghost">
                Cancelar
              </DialogClose>
              <Button disabled={!canWrite || isUpdatingSale} type="submit">
                {isUpdatingSale && <LoaderCircleIcon data-icon="inline-start" />}
                Salvar venda
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        onOpenChange={handleUndoDialogOpenChange}
        open={saleToUndo !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <Trash2Icon aria-hidden="true" />
            </AlertDialogMedia>
            <AlertDialogTitle>Excluir venda?</AlertDialogTitle>
            <AlertDialogDescription>
              A venda sera removida e a quantidade vendida voltara para o saldo
              do lote. Os totais financeiros serao recalculados.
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
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Cabecas</span>
                <span className="font-medium">
                  {formatNumber(getSaleQuantity(saleToUndo.sale, saleToUndo.lot))}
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
              Excluir venda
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
                  <span className="text-muted-foreground">Peso morto medio</span>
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
