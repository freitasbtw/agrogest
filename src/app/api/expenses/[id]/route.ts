import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import type { User } from "@supabase/supabase-js"
import { z } from "zod"

import { jsonError, readJson, zodIssues } from "@/lib/api"
import {
  expenseResponseSchema,
  expenseUpdateSchema,
} from "@/lib/schemas/agro"
import { writeLog } from "@/lib/supabase/logger"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { ExpenseUpdate } from "@/lib/supabase/database.types"

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
}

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

export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de despesa invalido.", 400)
  }

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const body = await readJson(request)
  const parsed = expenseUpdateSchema.safeParse(body)

  if (!parsed.success) {
    return jsonError("Dados da despesa invalidos.", 422, zodIssues(parsed.error))
  }

  if (Object.keys(parsed.data).length === 0) {
    return jsonError("Nenhum campo informado.", 400)
  }

  const { data: currentExpense, error: fetchError } = await auth.supabase
    .from("expenses")
    .select("*")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .single()

  if (fetchError || !currentExpense) {
    return jsonError("Despesa nao encontrada.", 404)
  }

  const updatePayload: ExpenseUpdate = parsed.data

  const { data: updatedExpense, error: updateError } = await auth.supabase
    .from("expenses")
    .update(updatePayload)
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .select("*")
    .single()

  if (updateError || !updatedExpense) {
    return jsonError("Nao foi possivel atualizar a despesa.", 500)
  }

  if (
    parsed.data.amount !== undefined &&
    parsed.data.amount !== currentExpense.amount &&
    currentExpense.amount > 0
  ) {
    const ratio = parsed.data.amount / currentExpense.amount

    const { data: allocations } = await auth.supabase
      .from("expense_allocations")
      .select("id, allocated_amount")
      .eq("expense_id", id.data)
      .eq("user_id", auth.user.id)

    if (allocations && allocations.length > 0) {
      await Promise.all(
        allocations.map((alloc) =>
          auth.supabase
            .from("expense_allocations")
            .update({ allocated_amount: Math.round(alloc.allocated_amount * ratio * 100) / 100 })
            .eq("id", alloc.id)
            .eq("user_id", auth.user.id)
        )
      )
    }
  }

  const { data: finalAllocations } = await auth.supabase
    .from("expense_allocations")
    .select("*")
    .eq("expense_id", id.data)
    .eq("user_id", auth.user.id)

  const responseData = { expense: updatedExpense, allocations: finalAllocations ?? [] }
  const response = expenseResponseSchema.safeParse(responseData)

  if (!response.success) {
    return jsonError("A API retornou uma despesa em formato inesperado.", 500)
  }

  revalidatePath("/expenses")
  revalidatePath("/dashboard")

  writeLog({ action: "update", resourceType: "expense", resourceId: id.data, resourceName: updatedExpense.description, userId: auth.user.id })

  return NextResponse.json(response.data)
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const params = await context.params
  const id = idSchema.safeParse(params.id)

  if (!id.success) {
    return jsonError("Identificador de despesa invalido.", 400)
  }

  const auth = await getAuthenticatedContext()

  if ("response" in auth) {
    return auth.response
  }

  const { data: expense, error: fetchError } = await auth.supabase
    .from("expenses")
    .select("description")
    .eq("id", id.data)
    .eq("user_id", auth.user.id)
    .single()

  if (fetchError || !expense) {
    return jsonError("Despesa nao encontrada.", 404)
  }

  const { error } = await auth.supabase
    .from("expenses")
    .delete()
    .eq("id", id.data)
    .eq("user_id", auth.user.id)

  if (error) {
    return jsonError("Nao foi possivel remover a despesa.", 500)
  }

  revalidatePath("/expenses")
  revalidatePath("/dashboard")

  writeLog({ action: "delete", resourceType: "expense", resourceId: id.data, resourceName: expense.description, userId: auth.user.id })

  return NextResponse.json({ ok: true })
}
