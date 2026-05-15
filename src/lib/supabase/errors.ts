type SupabaseErrorLike = {
  code?: string
  message?: string
}

export function isMissingSupabaseTable(
  error: SupabaseErrorLike | null | undefined,
  tableName: string
): boolean {
  if (!error) {
    return false
  }

  return (
    error.code === "PGRST205" &&
    (error.message?.includes(`'public.${tableName}'`) ||
      error.message?.includes(`'${tableName}'`) ||
      false)
  )
}

export function isMissingSupabaseColumn(
  error: SupabaseErrorLike | null | undefined,
  columnName: string
): boolean {
  if (!error) {
    return false
  }

  return (
    error.code === "PGRST204" ||
    error.message?.toLowerCase().includes(columnName.toLowerCase()) ||
    false
  )
}

export function isMissingSupabaseFunction(
  error: SupabaseErrorLike | null | undefined,
  functionName: string
): boolean {
  if (!error) {
    return false
  }

  return (
    error.code === "PGRST202" &&
    (error.message?.includes(functionName) || false)
  )
}

export function animalLotsMigrationMessage(): string {
  return "A tabela animal_lots não existe no Supabase remoto. Aplique a migration supabase/migrations/20260424143000_create_animal_lots.sql no projeto configurado."
}

export function animalBreedsMigrationMessage(): string {
  return "A tabela animal_breeds ou os novos campos de animais ainda não existem no Supabase remoto. Aplique a migration de parametrização de raças no projeto configurado."
}

export function lotSalesMigrationMessage(): string {
  return "A tabela lot_sales ainda não existe no Supabase remoto. Aplique a migration de vendas de lotes no projeto configurado."
}

export function salePriceReferencesMigrationMessage(): string {
  return "A tabela sale_price_references ainda não existe no Supabase remoto. Aplique a migration supabase/migrations/20260430120000_create_sale_price_references.sql no projeto configurado."
}

export function onboardingMigrationMessage(): string {
  return "A tabela user_onboarding ainda nao existe no Supabase remoto. Aplique a migration supabase/migrations/20260512120000_create_user_onboarding.sql no projeto configurado."
}

export function lotSaleOperationsMigrationMessage(): string {
  return "As funções transacionais de venda de lotes ainda não estão atualizadas no Supabase remoto. Aplique as migrations de vendas, incluindo supabase/migrations/20260505120000_allow_partial_lot_sales.sql."
}

export function lotSaleLiveWeightMigrationMessage(): string {
  return "A coluna average_live_weight_kg ainda nao existe no Supabase remoto. Aplique a migration supabase/migrations/20260515130000_add_lot_sale_live_weight.sql no projeto configurado."
}

export function lotQuantityZeroMigrationMessage(): string {
  return "O Supabase remoto ainda bloqueia saldo zero em lotes. Aplique a migration supabase/migrations/20260506130000_allow_full_lot_sale_zero_quantity.sql para permitir vender o lote inteiro."
}

export function atomicOperationsMigrationMessage(): string {
  return "As funções transacionais ainda não existem no Supabase remoto. Aplique a migration supabase/migrations/20260428120000_atomic_lot_expense_loss_functions.sql no projeto configurado."
}

export function lossActionsMigrationMessage(): string {
  return "As funções de edição e exclusão de baixas ainda não existem no Supabase remoto. Aplique a migration supabase/migrations/20260506120000_loss_edit_delete_actions.sql no projeto configurado."
}
