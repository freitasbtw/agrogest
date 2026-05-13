create or replace function public.clear_user_data()
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_activity_logs integer := 0;
  v_lot_sales integer := 0;
  v_expense_allocations integer := 0;
  v_expenses integer := 0;
  v_animal_lot_losses integer := 0;
  v_animal_losses integer := 0;
  v_animals integer := 0;
  v_animal_lots integer := 0;
  v_animal_breeds integer := 0;
  v_farms integer := 0;
  v_user_onboarding integer := 0;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.' using errcode = 'P0001';
  end if;

  delete from public.activity_logs where user_id = v_user_id;
  get diagnostics v_activity_logs = row_count;

  delete from public.lot_sales where user_id = v_user_id;
  get diagnostics v_lot_sales = row_count;

  delete from public.expense_allocations where user_id = v_user_id;
  get diagnostics v_expense_allocations = row_count;

  delete from public.expenses where user_id = v_user_id;
  get diagnostics v_expenses = row_count;

  delete from public.animal_lot_losses where user_id = v_user_id;
  get diagnostics v_animal_lot_losses = row_count;

  delete from public.animal_losses where user_id = v_user_id;
  get diagnostics v_animal_losses = row_count;

  delete from public.animals where user_id = v_user_id;
  get diagnostics v_animals = row_count;

  delete from public.animal_lots where user_id = v_user_id;
  get diagnostics v_animal_lots = row_count;

  delete from public.animal_breeds where user_id = v_user_id;
  get diagnostics v_animal_breeds = row_count;

  delete from public.farms where user_id = v_user_id;
  get diagnostics v_farms = row_count;

  delete from public.user_onboarding where user_id = v_user_id;
  get diagnostics v_user_onboarding = row_count;

  return jsonb_build_object(
    'activity_logs', v_activity_logs,
    'animal_breeds', v_animal_breeds,
    'animal_losses', v_animal_losses,
    'animal_lot_losses', v_animal_lot_losses,
    'animal_lots', v_animal_lots,
    'animals', v_animals,
    'expense_allocations', v_expense_allocations,
    'expenses', v_expenses,
    'farms', v_farms,
    'lot_sales', v_lot_sales,
    'user_onboarding', v_user_onboarding
  );
end;
$$;

revoke all on function public.clear_user_data() from public;
revoke all on function public.clear_user_data() from anon;
grant execute on function public.clear_user_data() to authenticated;
