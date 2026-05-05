import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import {
  jsonError,
  readJson,
  rpcErrorMessage,
  rpcErrorStatus,
  zodIssues,
} from "@/lib/api"
import { writeLog } from "@/lib/supabase/logger"
import {
  funruralRates,
  lotSaleInputSchema,
  lotSaleMutationResponseSchema,
  lotSaleUndoInputSchema,
} from "@/lib/schemas/agro"
import type { LotSaleInput } from "@/lib/schemas/agro"
import type { LotSale, LotSaleInsert } from "@/lib/supabase/database.types"
import {
  isMissingSupabaseFunction,
  isMissingSupabaseTable,
  lotSaleOperationsMigrationMessage,
  lotSalesMigrationMessage,
} from "@/lib/supabase/errors"
import { createSupabaseServerClient } from "@/lib/supabase/server"

type AuthenticatedContext = {
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>
  user: User
}

async function getAuthenticatedContext(): Promise<
  | AuthenticatedContext
  | { response: NextResponse }
> {
  const supabase = await createSupabaseServerClient()

  if (supabase === null) {
    return { response: jsonError("Supabase nao configurado.", 500) }
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || user === null) {
    return { response: jsonError("Sessao invalida.", 401) }
  }

  return { supabase, user }
}

function saleWithQuantity(
  sale: LotSale,
  quantitySold: number
): LotSale & { quantity_sold: number } {
  return { ...sale, quantity_sold: quantitySold }
}

function isQuantityZeroConstraintError(error: { code?: string; message?: string }) {
  return (
    error.code === "23514" &&
    (error.message?.includes("animal_lots_quantity_check") ||
      error.message?.includes("quantity") ||
      false)
  )
}

async function deactivateLotAnimals(
  context: AuthenticatedContext,
  lotId: string,
  saleDate: string
): Promise<void> {
  await context.supabase
    .from("animals")
    .update({
      exit_date: saleDate,
      exit_reason: "Venda do lote",
      is_active: false,
    })
    .eq("is_active", true)
    .eq("lot_id", lotId)
    .eq("user_id", context.user.id)
}

async function reactivateLotAnimals(
  context: AuthenticatedContext,
  lotId: string
): Promise<void> {
  await context.supabase
    .from("animals")
    .update({
      exit_date: null,
      exit_reason: null,
      exit_type: null,
      is_active: true,
    })
    .eq("exit_reason", "Venda do lote")
    .eq("lot_id", lotId)
    .eq("user_id", context.user.id)
}

async function recordLotSaleWithoutRpc(
  context: AuthenticatedContext,
  input: LotSaleInput
): Promise<NextResponse> {
  const { data: lot, error: lotError } = await context.supabase
    .from("animal_lots")
    .select("*")
    .eq("id", input.lot_id)
    .eq("user_id", context.user.id)
    .single()

  if (lotError) {
    return jsonError(
      isMissingSupabaseTable(lotError, "animal_lots")
        ? lotSaleOperationsMigrationMessage()
        : "Lote nao encontrado para a conta atual.",
      isMissingSupabaseTable(lotError, "animal_lots") ? 500 : 404
    )
  }

  if (lot.quantity <= 0) {
    return jsonError("O lote selecionado nao possui saldo de animais.", 422)
  }

  const { data: existingSale, error: existingSaleError } = await context.supabase
    .from("lot_sales")
    .select("id")
    .eq("lot_id", input.lot_id)
    .eq("user_id", context.user.id)
    .maybeSingle()

  if (existingSaleError) {
    return jsonError(
      isMissingSupabaseTable(existingSaleError, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel validar vendas anteriores do lote.",
      500
    )
  }

  if (existingSale !== null) {
    return jsonError("Este lote ja possui uma venda registrada.", 409)
  }

  const grossRevenue =
    (lot.quantity * input.average_weight_kg * input.price_per_arroba) / 15
  const funruralAmount = grossRevenue * funruralRates.total

  if (input.disclassification_discount > grossRevenue - funruralAmount) {
    return jsonError(
      "O desconto por desclassificacao nao pode superar o valor apos Funrural.",
      422
    )
  }

  const legacyPayload = {
    average_weight_kg: input.average_weight_kg,
    buyer_name: input.buyer_name,
    disclassification_discount: input.disclassification_discount,
    lot_id: input.lot_id,
    price_per_arroba: input.price_per_arroba,
    sale_date: input.sale_date,
    user_id: context.user.id,
  } as Omit<LotSaleInsert, "quantity_sold"> as LotSaleInsert

  const { data: sale, error } = await context.supabase
    .from("lot_sales")
    .insert(legacyPayload)
    .select("*")
    .single()

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel registrar a venda do lote.",
      500
    )
  }

  const { data: updatedLot, error: lotUpdateError } = await context.supabase
    .from("animal_lots")
    .update({ quantity: 0 })
    .eq("id", lot.id)
    .eq("user_id", context.user.id)
    .select("*")
    .single()

  if (lotUpdateError) {
    if (isQuantityZeroConstraintError(lotUpdateError)) {
      await deactivateLotAnimals(context, lot.id, input.sale_date)
      return NextResponse.json(
        {
          lot: { ...lot, quantity: 0 },
          sale: saleWithQuantity(sale, lot.quantity),
        },
        { status: 201 }
      )
    }

    await context.supabase
      .from("lot_sales")
      .delete()
      .eq("id", sale.id)
      .eq("user_id", context.user.id)

    return jsonError(
      isMissingSupabaseTable(lotUpdateError, "animal_lots")
        ? lotSaleOperationsMigrationMessage()
        : "Nao foi possivel baixar o saldo do lote vendido.",
      500
    )
  }

  await deactivateLotAnimals(context, lot.id, input.sale_date)
  return NextResponse.json(
    {
      lot: updatedLot,
      sale: saleWithQuantity(sale, lot.quantity),
    },
    { status: 201 }
  )
}

async function undoLotSaleWithoutRpc(
  context: AuthenticatedContext,
  saleId: string
): Promise<NextResponse> {
  const { data: sale, error: findError } = await context.supabase
    .from("lot_sales")
    .select("*")
    .eq("id", saleId)
    .eq("user_id", context.user.id)
    .maybeSingle()

  if (findError) {
    return jsonError(
      isMissingSupabaseTable(findError, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel localizar a venda do lote.",
      500
    )
  }

  if (sale === null) {
    return jsonError("Venda nao encontrada para a conta atual.", 404)
  }

  const { data: lot, error: lotError } = await context.supabase
    .from("animal_lots")
    .select("*")
    .eq("id", sale.lot_id)
    .eq("user_id", context.user.id)
    .single()

  if (lotError) {
    return jsonError(
      isMissingSupabaseTable(lotError, "animal_lots")
        ? lotSaleOperationsMigrationMessage()
        : "Lote da venda nao encontrado para a conta atual.",
      isMissingSupabaseTable(lotError, "animal_lots") ? 500 : 404
    )
  }

  const quantitySold =
    typeof (sale as Partial<LotSale>).quantity_sold === "number"
      ? (sale as LotSale).quantity_sold
      : Math.max(lot.initial_quantity - lot.quantity, lot.initial_quantity)
  const restoredQuantity = Math.min(
    lot.initial_quantity,
    lot.quantity + quantitySold
  )

  const { error } = await context.supabase
    .from("lot_sales")
    .delete()
    .eq("id", sale.id)
    .eq("user_id", context.user.id)

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel desfazer a venda do lote.",
      500
    )
  }

  const { data: updatedLot, error: lotUpdateError } = await context.supabase
    .from("animal_lots")
    .update({ quantity: restoredQuantity })
    .eq("id", lot.id)
    .eq("user_id", context.user.id)
    .select("*")
    .single()

  if (lotUpdateError) {
    return jsonError(
      isMissingSupabaseTable(lotUpdateError, "animal_lots")
        ? lotSaleOperationsMigrationMessage()
        : "A venda foi removida, mas nao foi possivel restaurar o saldo do lote.",
      500
    )
  }

  await reactivateLotAnimals(context, lot.id)
  return NextResponse.json({
    lot: updatedLot,
    sale: saleWithQuantity(sale, quantitySold),
  })
}

export async function GET(): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
    return context.response
  }

  const { data, error } = await context.supabase
    .from("lot_sales")
    .select("*")
    .eq("user_id", context.user.id)
    .order("sale_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel listar as vendas dos lotes.",
      500
    )
  }

  return NextResponse.json({ sales: data })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = lotSaleInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da venda invalidos.", 422, zodIssues(parsed.error))
  }

  const { data, error } = await context.supabase.rpc("record_lot_sale", {
    p_average_weight_kg: parsed.data.average_weight_kg,
    p_buyer_name: parsed.data.buyer_name,
    p_disclassification_discount: parsed.data.disclassification_discount,
    p_lot_id: parsed.data.lot_id,
    p_price_per_arroba: parsed.data.price_per_arroba,
    p_sale_date: parsed.data.sale_date,
  })

  if (error) {
    if (isMissingSupabaseFunction(error, "record_lot_sale")) {
      const response = await recordLotSaleWithoutRpc(context, parsed.data)

      revalidatePath("/sales")
      revalidatePath("/expenses")
      revalidatePath("/dashboard")
      revalidatePath("/animals")

      return response
    }

    return jsonError(
      rpcErrorMessage(error, "Nao foi possivel registrar a venda do lote."),
      rpcErrorStatus(error)
    )
  }

  const response = lotSaleMutationResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou uma venda em formato inesperado.", 500)
  }

  await deactivateLotAnimals(context, response.data.lot.id, response.data.sale.sale_date)

  revalidatePath("/sales")
  revalidatePath("/expenses")
  revalidatePath("/dashboard")
  revalidatePath("/animals")

  writeLog({ action: "create", resourceType: "lot_sale", resourceName: parsed.data.buyer_name, userId: context.user.id })

  return NextResponse.json(response.data, { status: 201 })
}

export async function DELETE(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = lotSaleUndoInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError(
      "Dados para desfazer a venda invalidos.",
      422,
      zodIssues(parsed.error)
    )
  }

  const { data, error } = await context.supabase.rpc("undo_lot_sale", {
    p_sale_id: parsed.data.sale_id,
  })

  if (error) {
    if (isMissingSupabaseFunction(error, "undo_lot_sale")) {
      const response = await undoLotSaleWithoutRpc(context, parsed.data.sale_id)

      revalidatePath("/sales")
      revalidatePath("/expenses")
      revalidatePath("/dashboard")
      revalidatePath("/animals")

      return response
    }

    return jsonError(
      rpcErrorMessage(error, "Nao foi possivel desfazer a venda do lote."),
      rpcErrorStatus(error)
    )
  }

  const response = lotSaleMutationResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou uma venda em formato inesperado.", 500)
  }

  await reactivateLotAnimals(context, response.data.lot.id)

  revalidatePath("/sales")
  revalidatePath("/expenses")
  revalidatePath("/dashboard")
  revalidatePath("/animals")

  writeLog({ action: "delete", resourceType: "lot_sale", userId: context.user.id })

  return NextResponse.json(response.data)
}
