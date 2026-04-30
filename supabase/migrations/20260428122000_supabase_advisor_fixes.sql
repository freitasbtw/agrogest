do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'rls_auto_enable'
      and pg_get_function_identity_arguments(p.oid) = ''
  ) then
    revoke execute on function public.rls_auto_enable() from public;
    revoke execute on function public.rls_auto_enable() from anon;
    revoke execute on function public.rls_auto_enable() from authenticated;
  end if;
end $$;

create index if not exists animal_lot_losses_lot_id_idx
on public.animal_lot_losses (lot_id);

create index if not exists animal_lot_losses_user_id_idx
on public.animal_lot_losses (user_id);

create index if not exists animal_losses_animal_id_idx
on public.animal_losses (animal_id);

create index if not exists animal_losses_lot_id_idx
on public.animal_losses (lot_id);

create index if not exists animal_losses_user_id_idx
on public.animal_losses (user_id);

create index if not exists animal_lots_breed_id_idx
on public.animal_lots (breed_id);

create index if not exists animals_breed_id_idx
on public.animals (breed_id);

create index if not exists animals_lot_id_idx
on public.animals (lot_id);

create index if not exists expense_allocations_expense_id_idx
on public.expense_allocations (expense_id);

create index if not exists expense_allocations_lot_id_idx
on public.expense_allocations (lot_id);

create index if not exists expenses_user_id_idx
on public.expenses (user_id);

create index if not exists lot_sales_lot_id_idx
on public.lot_sales (lot_id);
