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
  return "A tabela animal_lots nao existe no Supabase remoto. Aplique a migration supabase/migrations/20260424143000_create_animal_lots.sql no projeto configurado."
}

export function animalBreedsMigrationMessage(): string {
  return "A tabela animal_breeds ou os novos campos de animais ainda nao existem no Supabase remoto. Aplique a migration de parametrizacao de racas no projeto configurado."
}

export function lotSalesMigrationMessage(): string {
  return "A tabela lot_sales ainda nao existe no Supabase remoto. Aplique a migration de vendas de lotes no projeto configurado."
}

export function salePriceReferencesMigrationMessage(): string {
  return "A tabela sale_price_references ainda nao existe no Supabase remoto. Aplique a migration supabase/migrations/20260430120000_create_sale_price_references.sql no projeto configurado."
}

export function lotSaleOperationsMigrationMessage(): string {
  return "As funcoes transacionais de venda de lotes ainda nao estao atualizadas no Supabase remoto. Aplique as migrations de vendas, incluindo supabase/migrations/20260505120000_allow_partial_lot_sales.sql."
}

export function atomicOperationsMigrationMessage(): string {
  return "As funcoes transacionais ainda nao existem no Supabase remoto. Aplique a migration supabase/migrations/20260428120000_atomic_lot_expense_loss_functions.sql no projeto configurado."
}
