import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import {
  jsonError,
  readJson,
  rpcErrorMessage,
  rpcErrorStatus,
  zodIssues,
} from "@/lib/api"
import {
  salePriceReferenceInputSchema,
  salePriceReferenceResponseSchema,
} from "@/lib/schemas/agro"
import {
  isMissingSupabaseFunction,
  isMissingSupabaseTable,
  salePriceReferencesMigrationMessage,
} from "@/lib/supabase/errors"

export async function GET(): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const { data, error } = await context.supabase
    .from("sale_price_references")
    .select("*")
    .order("sale_month", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(30)

  if (error) {
    return jsonError(
      isMissingSupabaseTable(error, "sale_price_references")
        ? salePriceReferencesMigrationMessage()
        : "Nao foi possivel listar as referencias anonimas de preco.",
      500
    )
  }

  return NextResponse.json({ references: data })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = salePriceReferenceInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError(
      "Dados da referencia de preco invalidos.",
      422,
      zodIssues(parsed.error)
    )
  }

  const { data, error } = await context.supabase.rpc(
    "create_sale_price_reference",
    {
      p_sale_id: parsed.data.sale_id,
    }
  )

  if (error) {
    return jsonError(
      isMissingSupabaseFunction(error, "create_sale_price_reference")
        ? salePriceReferencesMigrationMessage()
        : rpcErrorMessage(
            error,
            "Nao foi possivel salvar a referencia anonima de preco."
          ),
      isMissingSupabaseFunction(error, "create_sale_price_reference")
        ? 500
        : rpcErrorStatus(error)
    )
  }

  const response = salePriceReferenceResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError(
      "A API retornou uma referencia de preco em formato inesperado.",
      500
    )
  }

  revalidatePath("/sales")

  revalidatePath("/management")

  return NextResponse.json(response.data, { status: 201 })
}
