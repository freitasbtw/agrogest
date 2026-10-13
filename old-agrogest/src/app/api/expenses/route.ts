import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
  resolveLotAccess,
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
import { expenseInputSchema, expenseResponseSchema } from "@/lib/schemas/agro"
import type { ExpenseInput } from "@/lib/schemas/agro"
import { allocateExpenseByLot } from "@/lib/domain/finance"
import { writeLog } from "@/lib/supabase/logger"
import type { ExpenseAllocationInsert } from "@/lib/supabase/database.types"
import {
  atomicOperationsMigrationMessage,
  isMissingSupabaseFunction,
} from "@/lib/supabase/errors"

function isExpenseOwnerUuidAggregateDrift(error: {
  code?: string
  message?: string
}): boolean {
  return (
    error.code === "42883" &&
    (error.message?.toLowerCase().includes("min(uuid)") ?? false)
  )
}

async function createExpenseWithoutRpc(
  context: AuthenticatedApiContext,
  input: ExpenseInput
): Promise<{ data: unknown } | { response: NextResponse }> {
  if (new Set(input.lot_ids).size !== input.lot_ids.length) {
    return { response: jsonError("Existem lotes repetidos no rateio.", 422) }
  }

  const { data: lots, error: lotsError } = await context.supabase
    .from("animal_lots")
    .select("entry_weight_kg,farm_id,id,quantity,user_id")
    .in("id", input.lot_ids)

  if (lotsError) {
    return {
      response: jsonError("Nao foi possivel carregar os lotes para rateio.", 500),
    }
  }

  if ((lots ?? []).length !== input.lot_ids.length) {
    return {
      response: jsonError(
        "Um ou mais lotes nao podem receber despesas pela sessao atual.",
        403
      ),
    }
  }

  const accesses = await Promise.all(
    input.lot_ids.map((lotId) =>
      resolveLotAccess(
        context.supabase,
        context.user.id,
        lotId,
        "expenses",
        "write"
      )
    )
  )
  const allowedAccesses = accesses.filter(
    (access): access is { farmId: string | null; ownerUserId: string } =>
      access !== null
  )

  if (allowedAccesses.length !== accesses.length) {
    return {
      response: jsonError(
        "Um ou mais lotes nao podem receber despesas pela sessao atual.",
        403
      ),
    }
  }

  const ownerUserIds = new Set(
    allowedAccesses.map((access) => access.ownerUserId)
  )

  if (ownerUserIds.size !== 1) {
    return {
      response: jsonError("Selecione lotes pertencentes a uma unica conta.", 422),
    }
  }

  const ownerUserId = allowedAccesses[0]?.ownerUserId

  if (!ownerUserId) {
    return { response: jsonError("Sessao invalida.", 401) }
  }

  let allocations: ReturnType<typeof allocateExpenseByLot>

  try {
    allocations = allocateExpenseByLot({
      amount: input.amount,
      lots: (lots ?? []).map((lot) => ({
        entryWeightKg: lot.entry_weight_kg,
        lotId: lot.id,
        quantity: lot.quantity,
      })),
      method: input.allocation_method,
    })
  } catch (error) {
    return {
      response: jsonError(
        error instanceof Error
          ? error.message
          : "Nao foi possivel calcular o rateio.",
        422
      ),
    }
  }

  const { data: expense, error: expenseError } = await context.supabase
    .from("expenses")
    .insert({
      allocation_method: input.allocation_method,
      amount: input.amount,
      description: input.description,
      expense_date: input.expense_date,
      user_id: ownerUserId,
    })
    .select("*")
    .single()

  if (expenseError) {
    return { response: jsonError("Nao foi possivel criar a despesa.", 500) }
  }

  const allocationRows: ExpenseAllocationInsert[] = allocations.map((allocation) => ({
    allocated_amount: allocation.allocatedAmount,
    basis_value: allocation.basisValue,
    expense_id: expense.id,
    lot_id: allocation.lotId,
    user_id: ownerUserId,
  }))

  const { data: createdAllocations, error: allocationsError } =
    await context.supabase
      .from("expense_allocations")
      .insert(allocationRows)
      .select("*")

  if (allocationsError) {
    await context.supabase
      .from("expenses")
      .delete()
      .eq("id", expense.id)
      .eq("user_id", ownerUserId)

    return {
      response: jsonError("Nao foi possivel criar o rateio da despesa.", 500),
    }
  }

  return {
    data: {
      allocations: createdAllocations,
      expense,
    },
  }
}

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

  const { data: rpcData, error } = await context.supabase.rpc(
    "create_expense_with_allocations",
    {
      p_allocation_method: parsed.data.allocation_method,
      p_amount: parsed.data.amount,
      p_description: parsed.data.description,
      p_expense_date: parsed.data.expense_date,
      p_lot_ids: parsed.data.lot_ids,
    }
  )

  let data: unknown = rpcData

  if (error) {
    if (isExpenseOwnerUuidAggregateDrift(error)) {
      const fallbackResult = await createExpenseWithoutRpc(context, parsed.data)

      if ("response" in fallbackResult) {
        return fallbackResult.response
      }

      data = fallbackResult.data
    } else {
      return jsonError(
        isMissingSupabaseFunction(error, "create_expense_with_allocations")
          ? atomicOperationsMigrationMessage()
          : rpcErrorMessage(error, "Nao foi possivel criar a despesa."),
        isMissingSupabaseFunction(error, "create_expense_with_allocations")
          ? 500
          : rpcErrorStatus(error)
      )
    }
  }

  const response = expenseResponseSchema.safeParse(data)

  if (!response.success) {
    return jsonError("A API retornou uma despesa em formato inesperado.", 500)
  }

  revalidatePath("/despesas")
  revalidatePath("/inicio")
  revalidatePath("/gestao")

  writeLog({
    action: "create",
    resourceName: parsed.data.description,
    resourceType: "expense",
    userId: context.user.id,
  })

  return NextResponse.json(response.data, { status: 201 })
}
