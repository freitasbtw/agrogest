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
import type {
  ExpenseAllocationInsert,
  ExpenseUpdate,
} from "@/lib/supabase/database.types"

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

  const shouldReallocate =
    parsed.data.amount !== undefined &&
    parsed.data.amount !== currentExpense.amount
  let nextAllocations = null

  if (shouldReallocate) {
    const { data: currentAllocations, error: allocationsError } =
      await auth.supabase
        .from("expense_allocations")
        .select("basis_value, lot_id")
        .eq("expense_id", id.data)

    if (allocationsError) {
      return jsonError("Nao foi possivel carregar o rateio da despesa.", 500)
    }

    if (currentAllocations && currentAllocations.length > 0) {
      const orderedAllocations = [...currentAllocations].sort((a, b) =>
        a.lot_id.localeCompare(b.lot_id)
      )
      const totalBasis = orderedAllocations.reduce(
        (total, allocation) => total + allocation.basis_value,
        0
      )

      if (totalBasis <= 0) {
        return jsonError("Nao foi possivel recalcular o rateio da despesa.", 422)
      }

      const amountCents = Math.round(parsed.data.amount! * 100)
      let allocatedCents = 0
      const allocationRows: ExpenseAllocationInsert[] = orderedAllocations.map(
        (allocation, index) => {
          const cents =
            index === orderedAllocations.length - 1
              ? amountCents - allocatedCents
              : Math.round((amountCents * allocation.basis_value) / totalBasis)

          allocatedCents += cents

          return {
            allocated_amount: cents / 100,
            basis_value: allocation.basis_value,
            expense_id: id.data,
            lot_id: allocation.lot_id,
            user_id: access.ownerUserId,
          }
        }
      )

      const { error: deleteAllocationsError } = await auth.supabase
        .from("expense_allocations")
        .delete()
        .eq("expense_id", id.data)

      if (deleteAllocationsError) {
        return jsonError("Nao foi possivel substituir o rateio da despesa.", 500)
      }

      const { data: insertedAllocations, error: insertAllocationsError } =
        await auth.supabase
          .from("expense_allocations")
          .insert(allocationRows)
          .select("*")

      if (insertAllocationsError) {
        return jsonError("Nao foi possivel recalcular o rateio da despesa.", 500)
      }

      nextAllocations = insertedAllocations
    }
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

  const { data: finalAllocations } =
    nextAllocations === null
      ? await auth.supabase
          .from("expense_allocations")
          .select("*")
          .eq("expense_id", id.data)
      : { data: nextAllocations }

  const responseData = { expense: updatedExpense, allocations: finalAllocations ?? [] }
  const response = expenseResponseSchema.safeParse(responseData)

  if (!response.success) {
    return jsonError("A API retornou uma despesa em formato inesperado.", 500)
  }

  revalidatePath("/despesas")
  revalidatePath("/inicio")
  revalidatePath("/gestao")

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

  revalidatePath("/despesas")
  revalidatePath("/inicio")
  revalidatePath("/gestao")

  writeLog({ action: "delete", actorUserId: auth.user.id, farmId: access.farmId, resourceType: "expense", resourceId: id.data, resourceName: expense.description, userId: access.ownerUserId })

  return NextResponse.json({ ok: true })
}
