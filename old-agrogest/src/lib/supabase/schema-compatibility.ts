export const expectedSupabaseMigrations = [
  "20260424120000_initial_schema",
  "20260428120000_atomic_lot_expense_loss_functions",
  "20260428121000_sync_remote_schema",
  "20260428122000_supabase_advisor_fixes",
  "20260428123000_restrict_atomic_rpc_execute",
  "20260430120000_create_sale_price_references",
  "20260430123000_atomic_lot_sale_functions",
  "20260504120000_create_activity_logs",
  "20260504130000_add_delete_policies",
  "20260505120000_allow_partial_lot_sales",
  "20260506120000_loss_edit_delete_actions",
  "20260506130000_allow_expense_update_delete",
  "20260506131000_allow_full_lot_sale_zero_quantity",
  "20260512120000_create_user_onboarding",
  "20260513120000_clear_user_data_rpc",
  "20260514120000_seed_default_bovine_breeds",
  "20260515130000_add_lot_sale_live_weight",
  "20260519120000_farm_collaboration_invites",
  "20260520120000_farm_invitation_preview",
  "20260529120000_rate_limits",
  "20260531120000_fix_expense_owner_uuid_aggregate",
] as const

export const expectedLatestSupabaseMigration =
  expectedSupabaseMigrations[expectedSupabaseMigrations.length - 1]

export const remoteSchemaFallbacks = [
  {
    detection: "PGRST205 public.animal_lots",
    fallback: "Mensagens de tabela ausente em loaders e rotas de lotes.",
    removeWhen: "Todos os ambientes remotos tiverem initial_schema aplicado.",
    requiredMigration: "20260424120000_initial_schema",
  },
  {
    detection: "PGRST202 create_expense_with_allocations/record_animal_loss",
    fallback: "Mensagem de migration transacional e bloqueio sem mutacao parcial.",
    removeWhen:
      "Ambientes remotos tiverem atomic_lot_expense_loss_functions aplicado.",
    requiredMigration: "20260428120000_atomic_lot_expense_loss_functions",
  },
  {
    detection: "PGRST202 record_lot_sale/undo_lot_sale",
    fallback: "Fluxo alternativo de venda/desfazer venda sem RPC.",
    removeWhen:
      "Ambientes remotos tiverem allow_partial_lot_sales e allow_full_lot_sale_zero_quantity aplicadas.",
    requiredMigration: "20260505120000_allow_partial_lot_sales",
  },
  {
    detection: "23514 animal_lots_quantity_check",
    fallback: "Mensagem especifica para saldo zero bloqueado no Supabase remoto.",
    removeWhen:
      "Ambientes remotos tiverem allow_full_lot_sale_zero_quantity aplicada.",
    requiredMigration: "20260506131000_allow_full_lot_sale_zero_quantity",
  },
  {
    detection: "PGRST202 update_animal_loss/delete_animal_loss",
    fallback: "Mensagem de migration para editar/excluir baixas.",
    removeWhen: "Ambientes remotos tiverem loss_edit_delete_actions aplicada.",
    requiredMigration: "20260506120000_loss_edit_delete_actions",
  },
  {
    detection: "PGRST205 public.sale_price_references",
    fallback: "Mensagem de migration para referencias anonimas de preco.",
    removeWhen:
      "Ambientes remotos tiverem create_sale_price_references aplicada.",
    requiredMigration: "20260430120000_create_sale_price_references",
  },
  {
    detection: "PGRST205 public.user_onboarding",
    fallback: "Mensagem de migration para onboarding do usuario.",
    removeWhen: "Ambientes remotos tiverem create_user_onboarding aplicada.",
    requiredMigration: "20260512120000_create_user_onboarding",
  },
  {
    detection: "PGRST202 clear_user_data",
    fallback: "Limpeza sequencial legada com verificacao pos-delete.",
    removeWhen: "Ambientes remotos tiverem clear_user_data_rpc aplicada.",
    requiredMigration: "20260513120000_clear_user_data_rpc",
  },
] as const
