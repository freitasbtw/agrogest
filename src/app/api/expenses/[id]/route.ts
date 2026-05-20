import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"
import { z } from "zod"

import {
  getAuthenticatedApiContext,
  isApiErrorResponse,
  resolveExpenseAccess,
} from "@/lib/api/auth"
import { jsonError, readJson, zodIssues } from "@/lib/api"
import {
  expenseResponseSchema,
  expenseUpdateSchema,
} from "@/lib/schemas/agro"
import { writeLog } from "@/lib/supabase/logger"
import type { ExpenseUpdate } from "@/lib/supabase/database.types"

const idSchema = z.string().uuid()

type RouteContext = {
  params: Promise<{ id: string }>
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

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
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
    .single()

  if (fetchError || !currentExpense) {
    return jsonError("Despesa nao encontrada.", 404)
  }

  const access = await resolveExpenseAccess(
    auth.supabase,
    auth.user.id,
    id.data,
    "write"
  )

  if (!access) {
    return jsonError("Sem permissao para editar esta despesa.", 403)
  }

  const updatePayload: ExpenseUpdate = { ...parsed.data, user_id: access.ownerUserId }

  const { data: updatedExpense, error: updateError } = await auth.supabase
    .from("expenses")
    .update(updatePayload)
    .eq("id", id.data)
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

    if (allocations && allocations.length > 0) {
      await Promise.all(
        allocations.map((alloc) =>
          auth.supabase
            .from("expense_allocations")
            .update({ allocated_amount: Math.round(alloc.allocated_amount * ratio * 100) / 100 })
            .eq("id", alloc.id)
        )
      )
    }
  }

  const { data: finalAllocations } = await auth.supabase
    .from("expense_allocations")
    .select("*")
    .eq("expense_id", id.data)

  const responseData = { expense: updatedExpense, allocations: finalAllocations ?? [] }
  const response = expenseResponseSchema.safeParse(responseData)

  if (!response.success) {
    return jsonError("A API retornou uma despesa em formato inesperado.", 500)
  }

  revalidatePath("/expenses")
  revalidatePath("/dashboard")
  revalidatePath("/management")

  writeLog({ action: "update", actorUserId: auth.user.id, farmId: access.farmId, resourceType: "expense", resourceId: id.data, resourceName: updatedExpense.description, userId: access.ownerUserId })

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

  const auth = await getAuthenticatedApiContext()

  if (isApiErrorResponse(auth)) {
    return auth.response
  }

  const { data: expense, error: fetchError } = await auth.supabase
    .from("expenses")
    .select("description")
    .eq("id", id.data)
    .single()

  if (fetchError || !expense) {
    return jsonError("Despesa nao encontrada.", 404)
  }

  const access = await resolveExpenseAccess(
    auth.supabase,
    auth.user.id,
    id.data,
    "write"
  )

  if (!access) {
    return jsonError("Sem permissao para remover esta despesa.", 403)
  }

  const { error } = await auth.supabase
    .from("expenses")
    .delete()
    .eq("id", id.data)

  if (error) {
    return jsonError("Nao foi possivel remover a despesa.", 500)
  }

  revalidatePath("/expenses")
  revalidatePath("/dashboard")
  revalidatePath("/management")

  writeLog({ action: "delete", actorUserId: auth.user.id, farmId: access.farmId, resourceType: "expense", resourceId: id.data, resourceName: expense.description, userId: access.ownerUserId })

  return NextResponse.json({ ok: true })
}
