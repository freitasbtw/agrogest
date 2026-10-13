# Compatibilidade do schema remoto

Este projeto usa as migrations em `supabase/migrations` como fonte de verdade. A lista versionada consumivel por codigo fica em `src/lib/supabase/schema-compatibility.ts`.

## Checklist antes de deploy

1. Confirmar que o projeto remoto correto esta ligado ao checkout local.
   - Conferir `.env.local` e `supabase/.temp/project-ref`.
   - O ref esperado para este checkout deve ser validado antes de aplicar DDL.
2. Conferir migrations aplicadas no Supabase remoto.
   - A ultima migration esperada e `20260531120000_fix_expense_owner_uuid_aggregate`.
   - Todas as entries em `expectedSupabaseMigrations` devem aparecer no historico remoto.
3. Fazer uma checagem de objeto, nao apenas de arquivo.
   - Tabelas: `animal_lots`, `animals`, `expenses`, `expense_allocations`, `lot_sales`, `activity_logs`, `sale_price_references`, `user_onboarding`.
   - Funcoes: `create_animal_lot_with_animals`, `create_expense_with_allocations`, `record_lot_sale`, `undo_lot_sale`, `record_animal_loss`, `record_animal_lot_loss`, `update_animal_loss`, `delete_animal_loss`, `update_animal_lot_loss`, `delete_animal_lot_loss`, `create_sale_price_reference`, `clear_user_data`.
   - Constraint critica: `animal_lots` deve aceitar `quantity >= 0`.
4. Rodar um smoke test autenticado.
   - Criar/listar recurso simples.
   - Registrar venda parcial de lote.
   - Desfazer venda.
   - Criar despesa rateada.
   - Confirmar que auditoria nao quebra o fluxo principal.

## Fallbacks

Fallbacks existem para evitar falha opaca quando o ambiente remoto esta atrasado, mas eles nao sao a fonte de verdade. O catalogo `remoteSchemaFallbacks` documenta:

- como o drift e detectado,
- qual comportamento alternativo existe,
- qual migration corrige o ambiente,
- quando o fallback pode ser removido.

Antes de remover qualquer fallback, confirme que todos os ambientes remotos ativos ja passaram pela migration indicada e por uma checagem de objeto.

## Procedimento quando houver drift

1. Nao assumir que o arquivo local foi aplicado remotamente.
2. Identificar a migration ausente pelo erro ou pelo catalogo.
3. Aplicar a migration no projeto remoto correto.
4. Repetir a checagem de objeto afetado.
5. So entao retestar o fluxo da aplicacao.
