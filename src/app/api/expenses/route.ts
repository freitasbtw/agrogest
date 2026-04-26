import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import { expenseInputSchema } from "@/lib/schemas/agro"
import type {
  ExpenseAllocationInsert,
  ExpenseInsert,
} from "@/lib/supabase/database.types"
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

function allocateAmount(
  amount: number,
  bases: Array<{ basisValue: number; lotId: string }>
): Array<{ allocatedAmount: number; basisValue: number; lotId: string }> {
  const totalBasis = bases.reduce((total, item) => total + item.basisValue, 0)
  const amountInCents = Math.round(amount * 100)
  let allocatedCents = 0

  return bases.map((item, index) => {
    const cents =
      index === bases.length - 1
        ? amountInCents - allocatedCents
        : Math.round((amountInCents * item.basisValue) / totalBasis)

    allocatedCents += cents

    return {
      allocatedAmount: cents / 100,
      basisValue: item.basisValue,
      lotId: item.lotId,
    }
  })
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

  const uniqueLotIds = Array.from(new Set(parsed.data.lot_ids))

  if (uniqueLotIds.length !== parsed.data.lot_ids.length) {
    return jsonError("Existem lotes repetidos no rateio.", 422)
  }

  const { data: lots, error: lotsError } = await context.supabase
    .from("animal_lots")
    .select("*")
    .eq("user_id", context.user.id)
    .in("id", uniqueLotIds)

  if (lotsError) {
    return jsonError("Nao foi possivel carregar os lotes do rateio.", 500)
  }

  if (lots.length !== uniqueLotIds.length) {
    return jsonError("Um ou mais lotes nao pertencem a conta atual.", 403)
  }

  const bases = lots.map((lot) => ({
    basisValue:
      parsed.data.allocation_method === "cabecas"
        ? lot.quantity
        : lot.quantity * lot.entry_weight_kg,
    lotId: lot.id,
  }))

  if (bases.some((item) => item.basisValue <= 0)) {
    return jsonError("Todos os lotes selecionados precisam ter saldo ou peso para rateio.", 422)
  }

  const expensePayload: ExpenseInsert = {
    allocation_method: parsed.data.allocation_method,
    amount: parsed.data.amount,
    description: parsed.data.description,
    expense_date: parsed.data.expense_date,
    user_id: context.user.id,
  }

  const { data: expense, error: expenseError } = await context.supabase
    .from("expenses")
    .insert(expensePayload)
    .select("*")
    .single()

  if (expenseError) {
    return jsonError("Nao foi possivel criar a despesa.", 500)
  }

  const allocationsPayload: ExpenseAllocationInsert[] = allocateAmount(
    parsed.data.amount,
    bases
  ).map((item) => ({
    allocated_amount: item.allocatedAmount,
    basis_value: item.basisValue,
    expense_id: expense.id,
    lot_id: item.lotId,
    user_id: context.user.id,
  }))

  const { data: allocations, error: allocationsError } = await context.supabase
    .from("expense_allocations")
    .insert(allocationsPayload)
    .select("*")

  if (allocationsError) {
    return jsonError("A despesa foi criada, mas o rateio nao foi salvo.", 500)
  }

  revalidatePath("/expenses")
  revalidatePath("/dashboard")

  return NextResponse.json({ allocations, expense }, { status: 201 })
}
