import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { jsonError, readJson, rpcErrorMessage, rpcErrorStatus, zodIssues } from "@/lib/api"
import {
  cleanSearchTerm,
  paginationFromSearchParams,
  paginationMeta,
} from "@/lib/api/pagination"
import { expenseInputSchema, expenseResponseSchema } from "@/lib/schemas/agro"
import { writeLog } from "@/lib/supabase/logger"
import {
  atomicOperationsMigrationMessage,
  isMissingSupabaseFunction,
} from "@/lib/supabase/errors"

export async function GET(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const url = new URL(request.url)
  const pagination = paginationFromSearchParams(url.searchParams)
  const dateFrom = url.searchParams.get("dateFrom")
  const dateTo = url.searchParams.get("dateTo")
  const search = cleanSearchTerm(url.searchParams.get("q"))
  let expensesQuery = context.supabase
    .from("expenses")
    .select("*", { count: "exact" })
    .eq("user_id", context.user.id)

  if (search) {
    expensesQuery = expensesQuery.ilike("description", `%${search}%`)
  }

  if (dateFrom) {
    expensesQuery = expensesQuery.gte("expense_date", dateFrom)
  }

  if (dateTo) {
    expensesQuery = expensesQuery.lte("expense_date", dateTo)
  }

  const expensesResult = await expensesQuery
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(pagination.from, pagination.to)

  const expenseIds = (expensesResult.data ?? []).map((expense) => expense.id)
  const allocationsResult = expenseIds.length
    ? await context.supabase
    .from("expense_allocations")
    .select("*")
    .eq("user_id", context.user.id)
        .in("expense_id", expenseIds)
    .order("created_at", { ascending: false })
    : { data: [], error: null }

  if (expensesResult.error || allocationsResult.error) {
    return jsonError("Nao foi possivel listar as despesas.", 500)
  }

  return NextResponse.json({
    allocations: allocationsResult.data,
    expenses: expensesResult.data,
    pagination: paginationMeta(expensesResult.count, pagination),
  })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const body = await readJson(request)
  const parsed = expenseInputSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da despesa invalidos.", 422, zodIssues(parsed.error))
  }

  const { data, error } = await context.supabase.rpc(
    "create_expense_with_allocations",
    {
      p_allocation_method: parsed.data.allocation_method,
      p_amount: parsed.data.amount,
      p_description: parsed.data.description,
      p_expense_date: parsed.data.expense_date,
      p_lot_ids: parsed.data.lot_ids,
    }
  )

  if (error) {
    return jsonError(
      isMissingSupabaseFunction(error, "create_expense_with_allocations")
        ? atomicOperationsMigrationMessage()
        : rpcErrorMessage(error, "Nao foi possivel criar a despesa."),
      isMissingSupabaseFunction(error, "create_expense_with_allocations")
        ? 500
        : rpcErrorStatus(error)
    )
  }

  const response = expenseResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou uma despesa em formato inesperado.", 500)
  }

  revalidatePath("/expenses")
  revalidatePath("/dashboard")

  writeLog({ action: "create", resourceType: "expense", resourceName: parsed.data.description, userId: context.user.id })

  return NextResponse.json(response.data, { status: 201 })
}
