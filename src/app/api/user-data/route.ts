import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import {
  jsonError,
  rpcErrorMessage,
  rpcErrorStatus,
  type ApiErrorBody,
} from "@/lib/api"
import {
  getAuthenticatedApiContext,
  type ApiSupabaseClient,
  isApiErrorResponse,
} from "@/lib/api/auth"
import { isMissingSupabaseFunction } from "@/lib/supabase/errors"

async function clearUserDataSequentially(
  supabase: ApiSupabaseClient,
  uid: string
): Promise<NextResponse<ApiErrorBody> | null> {
  // Fallback for remote projects that have not applied clear_user_data yet.
  const { error: e1 } = await supabase
    .from("activity_logs")
    .delete()
    .eq("user_id", uid)
  if (e1) return jsonError(`Erro ao limpar activity_logs: ${e1.message}`, 500)

  const { error: e2 } = await supabase
    .from("lot_sales")
    .delete()
    .eq("user_id", uid)
  if (e2) return jsonError(`Erro ao limpar lot_sales: ${e2.message}`, 500)

  const { error: e3 } = await supabase
    .from("expense_allocations")
    .delete()
    .eq("user_id", uid)
  if (e3) {
    return jsonError(`Erro ao limpar expense_allocations: ${e3.message}`, 500)
  }

  const { error: e4 } = await supabase
    .from("expenses")
    .delete()
    .eq("user_id", uid)
  if (e4) return jsonError(`Erro ao limpar expenses: ${e4.message}`, 500)

  const [
    { count: remainingExpenseAllocations, error: remainingAllocationsError },
    { count: remainingExpenses, error: remainingExpensesError },
  ] = await Promise.all([
    supabase
      .from("expense_allocations")
      .select("id", { count: "exact", head: true })
      .eq("user_id", uid),
    supabase
      .from("expenses")
      .select("id", { count: "exact", head: true })
      .eq("user_id", uid),
  ])

  if (remainingAllocationsError || remainingExpensesError) {
    return jsonError("Nao foi possivel confirmar a limpeza das despesas.", 500)
  }

  if ((remainingExpenseAllocations ?? 0) > 0 || (remainingExpenses ?? 0) > 0) {
    return jsonError(
      "As despesas nao foram removidas. Aplique a migration de permissao de exclusao de despesas.",
      500
    )
  }

  const { error: e5 } = await supabase
    .from("animal_lot_losses")
    .delete()
    .eq("user_id", uid)
  if (e5) {
    return jsonError(`Erro ao limpar animal_lot_losses: ${e5.message}`, 500)
  }

  const { error: e6 } = await supabase
    .from("animal_losses")
    .delete()
    .eq("user_id", uid)
  if (e6) return jsonError(`Erro ao limpar animal_losses: ${e6.message}`, 500)

  const { error: e7 } = await supabase
    .from("animals")
    .delete()
    .eq("user_id", uid)
  if (e7) return jsonError(`Erro ao limpar animals: ${e7.message}`, 500)

  const { error: e8 } = await supabase
    .from("animal_lots")
    .delete()
    .eq("user_id", uid)
  if (e8) return jsonError(`Erro ao limpar animal_lots: ${e8.message}`, 500)

  const { error: e9 } = await supabase
    .from("animal_breeds")
    .delete()
    .eq("user_id", uid)
  if (e9) return jsonError(`Erro ao limpar animal_breeds: ${e9.message}`, 500)

  const { error: e10 } = await supabase
    .from("farms")
    .delete()
    .eq("user_id", uid)
  if (e10) return jsonError(`Erro ao limpar farms: ${e10.message}`, 500)

  return null
}

export async function DELETE() {
  const context = await getAuthenticatedApiContext()

  if (isApiErrorResponse(context)) {
    return context.response
  }

  const { error } = await context.supabase.rpc("clear_user_data")

  if (error) {
    if (isMissingSupabaseFunction(error, "clear_user_data")) {
      const fallbackError = await clearUserDataSequentially(
        context.supabase,
        context.user.id
      )

      if (fallbackError) {
        return fallbackError
      }
    } else {
      return jsonError(
        rpcErrorMessage(error, "Nao foi possivel limpar os dados da conta."),
        rpcErrorStatus(error)
      )
    }
  }

  revalidatePath("/", "layout")

  return NextResponse.json({ ok: true })
}
