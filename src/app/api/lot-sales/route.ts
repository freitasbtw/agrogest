import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
  resolveLotAccess,
  resolveSaleAccess,
  type AuthenticatedApiContext,
} from "@/lib/api/auth"
import {
  jsonError,
  readJson,
  rpcErrorMessage,
  rpcErrorStatus,
  zodIssues,
} from "@/lib/api"
import {
  cleanSearchTerm,
  paginationFromSearchParams,
  paginationMeta,
} from "@/lib/api/pagination"
import { writeLog } from "@/lib/supabase/logger"
import {
  lotSaleInputSchema,
  lotSaleMutationResponseSchema,
  lotSaleUpdateInputSchema,
  lotSaleUndoInputSchema,
} from "@/lib/schemas/agro"
import {
  calculateRestoredLotQuantity,
  isDiscountAboveSaleRevenue,
} from "@/lib/domain/finance"
import type { LotSaleInput, LotSaleUpdateInput } from "@/lib/schemas/agro"
import type {
  LotSale,
  LotSaleInsert,
  LotSaleUpdate,
} from "@/lib/supabase/database.types"
import {
  isMissingSupabaseColumn,
  isMissingSupabaseFunction,
  isMissingSupabaseTable,
  lotSaleLiveWeightMigrationMessage,
  lotQuantityZeroMigrationMessage,
  lotSaleOperationsMigrationMessage,
  lotSalesMigrationMessage,
} from "@/lib/supabase/errors"

function saleWithQuantity(
  sale: LotSale,
  quantitySold: number
): LotSale & { quantity_sold: number } {
  return { ...sale, quantity_sold: quantitySold }
}

function saleExitReason(saleId: string): string {
  return `Venda do lote:${saleId}`
}

function isZeroLotQuantityConstraintError(error: {
  code?: string
  message?: string
}): boolean {
  const message = error.message?.toLowerCase() ?? ""

  return (
    error.code === "23514" &&
    (message.includes("animal_lots_quantity_check") ||
      message.includes("quantity > 0"))
  )
}

function lotSaleMutationErrorMessage(error: {
  code?: string
  message?: string
}): string {
  if (isMissingSupabaseTable(error, "lot_sales")) {
    return lotSalesMigrationMessage()
  }

  if (isMissingSupabaseColumn(error, "average_live_weight_kg")) {
    return lotSaleLiveWeightMigrationMessage()
  }

  return "Nao foi possivel salvar a venda do lote."
}

async function selectLotAnimalIdsForSale(
  context: AuthenticatedApiContext,
  lotId: string,
  ownerUserId: string,
  quantity: number
): Promise<string[]> {
  if (quantity <= 0) {
    return []
  }

  const { data } = await context.supabase
    .from("animals")
    .select("id")
    .eq("is_active", true)
    .eq("lot_id", lotId)
    .eq("user_id", ownerUserId)
    .order("created_at", { ascending: true })
    .limit(quantity)

  return (data ?? []).map((animal) => animal.id)
}

async function deactivateSoldLotAnimals(
  context: AuthenticatedApiContext,
  lotId: string,
  ownerUserId: string,
  saleId: string,
  saleDate: string,
  quantitySold: number
): Promise<void> {
  const animalIds = await selectLotAnimalIdsForSale(context, lotId, ownerUserId, quantitySold)

  if (animalIds.length === 0) {
    return
  }

  await context.supabase
    .from("animals")
    .update({
      exit_date: saleDate,
      exit_reason: saleExitReason(saleId),
      is_active: false,
    })
    .in("id", animalIds)
    .eq("user_id", ownerUserId)
}

async function reactivateSoldLotAnimals(
  context: AuthenticatedApiContext,
  lotId: string,
  ownerUserId: string,
  saleId: string,
  quantitySold: number
): Promise<void> {
  if (quantitySold <= 0) {
    return
  }

  const { data } = await context.supabase
    .from("animals")
    .select("id")
    .eq("is_active", false)
    .eq("lot_id", lotId)
    .eq("user_id", ownerUserId)
    .eq("exit_reason", saleExitReason(saleId))
    .order("updated_at", { ascending: false })
    .limit(quantitySold)

  const animalIds = (data ?? []).map((animal) => animal.id)

  if (animalIds.length < quantitySold) {
    const remaining = quantitySold - animalIds.length
    const { data: legacyData } = await context.supabase
      .from("animals")
      .select("id")
      .eq("is_active", false)
      .eq("lot_id", lotId)
      .eq("user_id", ownerUserId)
      .eq("exit_reason", "Venda do lote")
      .order("updated_at", { ascending: false })
      .limit(remaining)

    animalIds.push(...(legacyData ?? []).map((animal) => animal.id))
  }

  if (animalIds.length === 0) {
    return
  }

  await context.supabase
    .from("animals")
    .update({
      exit_date: null,
      exit_reason: null,
      exit_type: null,
      is_active: true,
    })
    .in("id", animalIds)
    .eq("user_id", ownerUserId)
}

async function updateSoldLotAnimalsSaleDate(
  context: AuthenticatedApiContext,
  saleId: string,
  saleDate: string,
  ownerUserId: string
): Promise<void> {
  await context.supabase
    .from("animals")
    .update({ exit_date: saleDate })
    .eq("is_active", false)
    .eq("exit_reason", saleExitReason(saleId))
    .eq("user_id", ownerUserId)
}

async function recordLotSaleWithoutRpc(
  context: AuthenticatedApiContext,
  input: LotSaleInput
): Promise<NextResponse> {
  const { data: lot, error: lotError } = await context.supabase
    .from("animal_lots")
    .select("*")
    .eq("id", input.lot_id)
    .single()

  if (lotError) {
    return jsonError(
      isMissingSupabaseTable(lotError, "animal_lots")
        ? lotSaleOperationsMigrationMessage()
        : "Lote nao encontrado para a conta atual.",
      isMissingSupabaseTable(lotError, "animal_lots") ? 500 : 404
    )
  }

  const access = await resolveLotAccess(
    context.supabase,
    context.user.id,
    input.lot_id,
    "sales",
    "write"
  )

  if (!access) {
    return jsonError("Sem permissao para registrar venda neste lote.", 403)
  }

  if (lot.quantity <= 0) {
    return jsonError("O lote selecionado nao possui saldo de animais.", 422)
  }

  if (input.quantity_sold > lot.quantity) {
    return jsonError(
      `O lote selecionado possui apenas ${lot.quantity} cabecas disponiveis.`,
      422
    )
  }

  if (
    isDiscountAboveSaleRevenue({
      averageWeightKg: input.average_weight_kg,
      disclassificationDiscount: input.disclassification_discount,
      pricePerArroba: input.price_per_arroba,
      quantitySold: input.quantity_sold,
    })
  ) {
    return jsonError(
      "O desconto por desclassificacao nao pode superar o valor apos Funrural.",
      422
    )
  }

  const payload: LotSaleInsert = {
    average_weight_kg: input.average_weight_kg,
    buyer_name: input.buyer_name,
    disclassification_discount: input.disclassification_discount,
    lot_id: input.lot_id,
    price_per_arroba: input.price_per_arroba,
    quantity_sold: input.quantity_sold,
    sale_date: input.sale_date,
    user_id: access.ownerUserId,
  }

  if (input.average_live_weight_kg !== undefined) {
    payload.average_live_weight_kg = input.average_live_weight_kg
  }

  const { data: sale, error } = await context.supabase
    .from("lot_sales")
    .insert(payload)
    .select("*")
    .single()

  if (error) {
    return jsonError(
      lotSaleMutationErrorMessage(error),
      500
    )
  }

  const { data: updatedLot, error: lotUpdateError } = await context.supabase
    .from("animal_lots")
    .update({ quantity: lot.quantity - input.quantity_sold })
    .eq("id", lot.id)
    .eq("user_id", access.ownerUserId)
    .select("*")
    .single()

  if (lotUpdateError) {
    await context.supabase
      .from("lot_sales")
      .delete()
      .eq("id", sale.id)
      .eq("user_id", access.ownerUserId)

    return jsonError(
      isZeroLotQuantityConstraintError(lotUpdateError)
        ? lotQuantityZeroMigrationMessage()
        : isMissingSupabaseTable(lotUpdateError, "animal_lots")
        ? lotSaleOperationsMigrationMessage()
        : "Nao foi possivel baixar o saldo do lote vendido.",
      isZeroLotQuantityConstraintError(lotUpdateError) ? 422 : 500
    )
  }

  await deactivateSoldLotAnimals(
    context,
    lot.id,
    access.ownerUserId,
    sale.id,
    input.sale_date,
    input.quantity_sold
  )

  return NextResponse.json(
    {
      lot: updatedLot,
      sale: saleWithQuantity(sale, input.quantity_sold),
    },
    { status: 201 }
  )
}

async function undoLotSaleWithoutRpc(
  context: AuthenticatedApiContext,
  saleId: string
): Promise<NextResponse> {
  const { data: sale, error: findError } = await context.supabase
    .from("lot_sales")
    .select("*")
    .eq("id", saleId)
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

  const access = await resolveSaleAccess(
    context.supabase,
    context.user.id,
    saleId,
    "write"
  )

  if (!access) {
    return jsonError("Sem permissao para desfazer esta venda.", 403)
  }

  const { data: lot, error: lotError } = await context.supabase
    .from("animal_lots")
    .select("*")
    .eq("id", sale.lot_id)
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
  const restoredQuantity = calculateRestoredLotQuantity({
    currentQuantity: lot.quantity,
    initialQuantity: lot.initial_quantity,
    quantitySold,
  })

  const { error } = await context.supabase
    .from("lot_sales")
    .delete()
    .eq("id", sale.id)
    .eq("user_id", access.ownerUserId)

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
    .eq("user_id", access.ownerUserId)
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

  await reactivateSoldLotAnimals(context, lot.id, access.ownerUserId, sale.id, quantitySold)

  return NextResponse.json({
    lot: updatedLot,
    sale: saleWithQuantity(sale, quantitySold),
  })
}

async function updateLotSaleWithoutRpc(
  context: AuthenticatedApiContext,
  input: LotSaleUpdateInput
): Promise<NextResponse> {
  const { data: sale, error: findError } = await context.supabase
    .from("lot_sales")
    .select("*")
    .eq("id", input.sale_id)
    .maybeSingle()

  if (findError) {
    return jsonError(lotSaleMutationErrorMessage(findError), 500)
  }

  if (sale === null) {
    return jsonError("Venda nao encontrada para a conta atual.", 404)
  }

  const access = await resolveSaleAccess(
    context.supabase,
    context.user.id,
    input.sale_id,
    "write"
  )

  if (!access) {
    return jsonError("Sem permissao para editar esta venda.", 403)
  }

  const { data: lot, error: lotError } = await context.supabase
    .from("animal_lots")
    .select("*")
    .eq("id", sale.lot_id)
    .single()

  if (lotError) {
    return jsonError(
      isMissingSupabaseTable(lotError, "animal_lots")
        ? lotSaleOperationsMigrationMessage()
        : "Lote da venda nao encontrado para a conta atual.",
      isMissingSupabaseTable(lotError, "animal_lots") ? 500 : 404
    )
  }

  const previousQuantitySold =
    typeof (sale as Partial<LotSale>).quantity_sold === "number"
      ? (sale as LotSale).quantity_sold
      : Math.max(lot.initial_quantity - lot.quantity, lot.initial_quantity)
  const availableQuantity = lot.quantity + previousQuantitySold

  if (input.quantity_sold > availableQuantity) {
    return jsonError(
      `O lote possui apenas ${availableQuantity} cabecas disponiveis para este ajuste.`,
      422
    )
  }

  if (
    isDiscountAboveSaleRevenue({
      averageWeightKg: input.average_weight_kg,
      disclassificationDiscount: input.disclassification_discount,
      pricePerArroba: input.price_per_arroba,
      quantitySold: input.quantity_sold,
    })
  ) {
    return jsonError(
      "O desconto por desclassificacao nao pode superar o valor apos Funrural.",
      422
    )
  }

  const updatePayload: LotSaleUpdate = {
    average_weight_kg: input.average_weight_kg,
    buyer_name: input.buyer_name,
    disclassification_discount: input.disclassification_discount,
    price_per_arroba: input.price_per_arroba,
    quantity_sold: input.quantity_sold,
    sale_date: input.sale_date,
  }

  if (input.average_live_weight_kg !== undefined) {
    updatePayload.average_live_weight_kg = input.average_live_weight_kg
  }

  const { data: updatedSale, error: updateError } = await context.supabase
    .from("lot_sales")
    .update(updatePayload)
    .eq("id", sale.id)
    .eq("user_id", access.ownerUserId)
    .select("*")
    .single()

  if (updateError) {
    return jsonError(lotSaleMutationErrorMessage(updateError), 500)
  }

  const nextLotQuantity =
    lot.quantity + previousQuantitySold - input.quantity_sold
  const { data: updatedLot, error: lotUpdateError } = await context.supabase
    .from("animal_lots")
    .update({ quantity: nextLotQuantity })
    .eq("id", lot.id)
    .eq("user_id", access.ownerUserId)
    .select("*")
    .single()

  if (lotUpdateError) {
    const rollbackPayload: LotSaleUpdate = {
      average_weight_kg: sale.average_weight_kg,
      buyer_name: sale.buyer_name,
      disclassification_discount: sale.disclassification_discount,
      price_per_arroba: sale.price_per_arroba,
      quantity_sold: previousQuantitySold,
      sale_date: sale.sale_date,
    }

    if (sale.average_live_weight_kg !== undefined) {
      rollbackPayload.average_live_weight_kg = sale.average_live_weight_kg
    }

    await context.supabase
      .from("lot_sales")
      .update(rollbackPayload)
      .eq("id", sale.id)
      .eq("user_id", access.ownerUserId)

    return jsonError(
      isZeroLotQuantityConstraintError(lotUpdateError)
        ? lotQuantityZeroMigrationMessage()
        : isMissingSupabaseTable(lotUpdateError, "animal_lots")
        ? lotSaleOperationsMigrationMessage()
        : "Nao foi possivel ajustar o saldo do lote vendido.",
      isZeroLotQuantityConstraintError(lotUpdateError) ? 422 : 500
    )
  }

  const quantityDelta = input.quantity_sold - previousQuantitySold

  if (quantityDelta > 0) {
    await deactivateSoldLotAnimals(
      context,
      lot.id,
      access.ownerUserId,
      sale.id,
      input.sale_date,
      quantityDelta
    )
  } else if (quantityDelta < 0) {
    await reactivateSoldLotAnimals(
      context,
      lot.id,
      access.ownerUserId,
      sale.id,
      Math.abs(quantityDelta)
    )
  }

  await updateSoldLotAnimalsSaleDate(
    context,
    sale.id,
    input.sale_date,
    access.ownerUserId
  )

  return NextResponse.json({
    lot: updatedLot,
    sale: saleWithQuantity(updatedSale, input.quantity_sold),
  })
}

export async function GET(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const url = new URL(request.url)
  const dateFrom = url.searchParams.get("dateFrom")
  const dateTo = url.searchParams.get("dateTo")
  const lotId = url.searchParams.get("lotId")
  const pagination = paginationFromSearchParams(url.searchParams)
  const search = cleanSearchTerm(url.searchParams.get("q"))
  let query = context.supabase
    .from("lot_sales")
    .select("*", { count: "exact" })

  if (search) {
    query = query.ilike("buyer_name", `%${search}%`)
  }

  if (lotId) {
    query = query.eq("lot_id", lotId)
  }

  if (dateFrom) {
    query = query.gte("sale_date", dateFrom)
  }

  if (dateTo) {
    query = query.lte("sale_date", dateTo)
  }

  const { count, data, error } = await query
    .order("sale_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(pagination.from, pagination.to)

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "lot_sales")
        ? lotSalesMigrationMessage()
        : "Nao foi possivel listar as vendas dos lotes.",
      500
    )
  }

  return NextResponse.json({
    pagination: paginationMeta(count, pagination),
    sales: data,
  })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = lotSaleInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da venda invalidos.", 422, zodIssues(parsed.error))
  }

  if (parsed.data.average_live_weight_kg != null) {
    const response = await recordLotSaleWithoutRpc(context, parsed.data)

    revalidatePath("/sales")
    revalidatePath("/expenses")
    revalidatePath("/dashboard")
    revalidatePath("/management")
    revalidatePath("/animals")

    if (response.ok) {
      writeLog({
        action: "create",
        resourceName: parsed.data.buyer_name,
        resourceType: "lot_sale",
        userId: context.user.id,
      })
    }

    return response
  }

  const { data, error } = await context.supabase.rpc("record_lot_sale", {
    p_average_weight_kg: parsed.data.average_weight_kg,
    p_buyer_name: parsed.data.buyer_name,
    p_disclassification_discount: parsed.data.disclassification_discount,
    p_lot_id: parsed.data.lot_id,
    p_price_per_arroba: parsed.data.price_per_arroba,
    p_quantity_sold: parsed.data.quantity_sold,
    p_sale_date: parsed.data.sale_date,
  })

  if (error) {
    if (isMissingSupabaseFunction(error, "record_lot_sale")) {
      const response = await recordLotSaleWithoutRpc(context, parsed.data)

      revalidatePath("/sales")
      revalidatePath("/expenses")
      revalidatePath("/dashboard")
      revalidatePath("/management")
      revalidatePath("/animals")

      return response
    }

    return jsonError(
      isZeroLotQuantityConstraintError(error)
        ? lotQuantityZeroMigrationMessage()
        : rpcErrorMessage(error, "Nao foi possivel registrar a venda do lote."),
      rpcErrorStatus(error)
    )
  }

  const response = lotSaleMutationResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou uma venda em formato inesperado.", 500)
  }

  await deactivateSoldLotAnimals(
    context,
    response.data.lot.id,
    response.data.lot.user_id,
    response.data.sale.id,
    response.data.sale.sale_date,
    response.data.sale.quantity_sold
  )

  revalidatePath("/sales")
  revalidatePath("/expenses")
  revalidatePath("/dashboard")
  revalidatePath("/management")
  revalidatePath("/animals")

  writeLog({ action: "create", resourceType: "lot_sale", resourceName: parsed.data.buyer_name, userId: context.user.id })

  return NextResponse.json(response.data, { status: 201 })
}

export async function PATCH(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = lotSaleUpdateInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da venda invalidos.", 422, zodIssues(parsed.error))
  }

  const response = await updateLotSaleWithoutRpc(context, parsed.data)

  revalidatePath("/sales")
  revalidatePath("/expenses")
  revalidatePath("/dashboard")
  revalidatePath("/management")
  revalidatePath("/animals")

  if (response.ok) {
    writeLog({
      action: "update",
      resourceName: parsed.data.buyer_name,
      resourceType: "lot_sale",
      userId: context.user.id,
    })
  }

  return response
}

export async function DELETE(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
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
      revalidatePath("/management")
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

  await reactivateSoldLotAnimals(
    context,
    response.data.lot.id,
    response.data.lot.user_id,
    response.data.sale.id,
    response.data.sale.quantity_sold
  )

  revalidatePath("/sales")
  revalidatePath("/expenses")
  revalidatePath("/dashboard")
  revalidatePath("/management")
  revalidatePath("/animals")

  writeLog({ action: "delete", resourceType: "lot_sale", userId: context.user.id })

  return NextResponse.json(response.data)
}
