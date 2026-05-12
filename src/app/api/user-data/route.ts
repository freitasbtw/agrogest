import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"

import { jsonError } from "@/lib/api"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function DELETE() {
  const supabase = await createSupabaseServerClient()
  if (!supabase) return jsonError("Supabase não configurado.", 503)

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return jsonError("Não autenticado.", 401)

  const uid = user.id

  // Delete in dependency order (leaf tables first) to respect FK constraints.
  const { error: e1 } = await supabase.from("activity_logs").delete().eq("user_id", uid)
  if (e1) return jsonError(`Erro ao limpar activity_logs: ${e1.message}`, 500)

  const { error: e2 } = await supabase.from("lot_sales").delete().eq("user_id", uid)
  if (e2) return jsonError(`Erro ao limpar lot_sales: ${e2.message}`, 500)

  const { error: e3 } = await supabase.from("expense_allocations").delete().eq("user_id", uid)
  if (e3) return jsonError(`Erro ao limpar expense_allocations: ${e3.message}`, 500)

  const { error: e4 } = await supabase.from("expenses").delete().eq("user_id", uid)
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
    return jsonError("Não foi possível confirmar a limpeza das despesas.", 500)
  }

  if ((remainingExpenseAllocations ?? 0) > 0 || (remainingExpenses ?? 0) > 0) {
    return jsonError(
      "As despesas não foram removidas. Aplique a migration de permissão de exclusão de despesas.",
      500
    )
  }

  const { error: e5 } = await supabase.from("animal_lot_losses").delete().eq("user_id", uid)
  if (e5) return jsonError(`Erro ao limpar animal_lot_losses: ${e5.message}`, 500)

  const { error: e6 } = await supabase.from("animal_losses").delete().eq("user_id", uid)
  if (e6) return jsonError(`Erro ao limpar animal_losses: ${e6.message}`, 500)

  const { error: e7 } = await supabase.from("animals").delete().eq("user_id", uid)
  if (e7) return jsonError(`Erro ao limpar animals: ${e7.message}`, 500)

  const { error: e8 } = await supabase.from("animal_lots").delete().eq("user_id", uid)
  if (e8) return jsonError(`Erro ao limpar animal_lots: ${e8.message}`, 500)

  const { error: e9 } = await supabase.from("animal_breeds").delete().eq("user_id", uid)
  if (e9) return jsonError(`Erro ao limpar animal_breeds: ${e9.message}`, 500)

  const { error: e10 } = await supabase.from("farms").delete().eq("user_id", uid)
  if (e10) return jsonError(`Erro ao limpar farms: ${e10.message}`, 500)

  revalidatePath("/", "layout")

  return NextResponse.json({ ok: true })
}
