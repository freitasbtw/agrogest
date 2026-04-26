import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { funruralRates, lotSaleInputSchema } from "@/lib/schemas/agro"
import type { LotSaleInsert } from "@/lib/supabase/database.types"
import {
  animalLotsMigrationMessage,
  isMissingSupabaseTable,
  lotSalesMigrationMessage,
} from "@/lib/supabase/errors"
import { createSupabaseServerClient } from "@/lib/supabase/server"

async function getAuthenticatedContext(): Promise<
  | {
      supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>
      user: User
    }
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

  const { data: lot, error: lotError } = await context.supabase
    .from("animal_lots")
    .select("id,quantity")
    .eq("id", parsed.data.lot_id)
    .eq("user_id", context.user.id)
    .single()

  if (lotError) {
    return jsonError(
      isMissingSupabaseTable(lotError, "animal_lots")
        ? animalLotsMigrationMessage()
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
    .eq("lot_id", parsed.data.lot_id)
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
    (lot.quantity * parsed.data.average_weight_kg * parsed.data.price_per_arroba) /
    15
  const funruralAmount = grossRevenue * funruralRates.total

  if (parsed.data.disclassification_discount > grossRevenue - funruralAmount) {
    return jsonError(
      "O desconto por desclassificacao nao pode superar o valor apos Funrural.",
      422
    )
  }

  const payload: LotSaleInsert = {
    average_weight_kg: parsed.data.average_weight_kg,
    buyer_name: parsed.data.buyer_name,
    disclassification_discount: parsed.data.disclassification_discount,
    lot_id: parsed.data.lot_id,
    price_per_arroba: parsed.data.price_per_arroba,
    sale_date: parsed.data.sale_date,
    user_id: context.user.id,
  }

  const { data: sale, error } = await context.supabase
    .from("lot_sales")
    .insert(payload)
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

  revalidatePath("/sales")
  revalidatePath("/expenses")
  revalidatePath("/dashboard")

  return NextResponse.json({ sale }, { status: 201 })
}
