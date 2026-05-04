import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, rpcErrorMessage, rpcErrorStatus, zodIssues } from "@/lib/api"
import { expenseInputSchema, expenseResponseSchema } from "@/lib/schemas/agro"
import { writeLog } from "@/lib/supabase/logger"
import {
  atomicOperationsMigrationMessage,
  isMissingSupabaseFunction,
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

  const expensesPromise = context.supabase
    .from("expenses")
    .select("*")
    .eq("user_id", context.user.id)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
  const allocationsPromise = context.supabase
    .from("expense_allocations")
    .select("*")
    .eq("user_id", context.user.id)
    .order("created_at", { ascending: false })

  const [expensesResult, allocationsResult] = await Promise.all([
    expensesPromise,
    allocationsPromise,
  ])

  if (expensesResult.error || allocationsResult.error) {
    return jsonError("Nao foi possivel listar as despesas.", 500)
  }

  return NextResponse.json({
    allocations: allocationsResult.data,
    expenses: expensesResult.data,
  })
}

export async function POST(request: Request): Promise<NextResponse> {
  const context = await getAuthenticatedContext()

  if ("response" in context) {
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
