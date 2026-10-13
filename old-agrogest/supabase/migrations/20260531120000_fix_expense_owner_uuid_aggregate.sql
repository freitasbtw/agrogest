-- Fix expense allocation RPC on Postgres instances without uuid min/max aggregates.
-- The selected lots are already validated to belong to one owner, so casting to
-- text only chooses that single owner without relying on a uuid aggregate.

create or replace function public.create_expense_with_allocations(
  p_allocation_method public.expense_allocation_method,
  p_amount numeric,
  p_description text,
  p_expense_date date,
  p_lot_ids uuid[]
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_actor_user_id uuid := (select auth.uid());
  v_owner_user_id uuid;
  v_expense public.expenses%rowtype;
  v_allocation public.expense_allocations%rowtype;
  v_allocations jsonb := '[]'::jsonb;
  v_lot_basis record;
  v_requested_count integer;
  v_distinct_count integer;
  v_matching_count integer;
  v_owner_count integer;
  v_total_basis numeric;
  v_amount_cents bigint := round(p_amount * 100)::bigint;
  v_allocated_cents bigint := 0;
  v_cents bigint;
  v_index integer := 0;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select count(*), count(distinct lot_id)
  into v_requested_count, v_distinct_count
  from unnest(p_lot_ids) as selected(lot_id);

  if v_requested_count = 0 then
    raise exception 'Selecione ao menos um lote para rateio.';
  end if;

  if v_requested_count <> v_distinct_count then
    raise exception 'Existem lotes repetidos no rateio.';
  end if;

  select
    count(*),
    count(distinct user_id),
    max(user_id::text)::uuid,
    sum(
      case
        when p_allocation_method = 'cabecas' then quantity
        else quantity * entry_weight_kg
      end
    )
  into v_matching_count, v_owner_count, v_owner_user_id, v_total_basis
  from public.animal_lots
  where id = any(p_lot_ids)
    and (
      (
        user_id = v_actor_user_id
        and farm_id is null
      )
      or public.user_can_write_lot(id, 'expenses')
    );

  if v_matching_count <> v_requested_count then
    raise exception 'Um ou mais lotes nao podem receber despesas pela sessao atual.';
  end if;

  if v_owner_count <> 1 then
    raise exception 'Selecione lotes pertencentes a uma unica conta.';
  end if;

  if v_total_basis is null or v_total_basis <= 0 then
    raise exception 'Todos os lotes selecionados precisam ter saldo ou peso para rateio.';
  end if;

  insert into public.expenses (
    allocation_method,
    amount,
    description,
    expense_date,
    user_id
  )
  values (
    p_allocation_method,
    p_amount,
    p_description,
    p_expense_date,
    v_owner_user_id
  )
  returning * into v_expense;

  for v_lot_basis in
    select
      id as lot_id,
      case
        when p_allocation_method = 'cabecas' then quantity
        else quantity * entry_weight_kg
      end as basis_value
    from public.animal_lots
    where id = any(p_lot_ids)
      and user_id = v_owner_user_id
    order by id
  loop
    v_index := v_index + 1;

    if v_index = v_matching_count then
      v_cents := v_amount_cents - v_allocated_cents;
    else
      v_cents := round((v_amount_cents * v_lot_basis.basis_value) / v_total_basis)::bigint;
    end if;

    v_allocated_cents := v_allocated_cents + v_cents;

    insert into public.expense_allocations (
      allocated_amount,
      basis_value,
      expense_id,
      lot_id,
      user_id
    )
    values (
      v_cents::numeric / 100,
      v_lot_basis.basis_value,
      v_expense.id,
      v_lot_basis.lot_id,
      v_owner_user_id
    )
    returning * into v_allocation;

    v_allocations := v_allocations || jsonb_build_array(to_jsonb(v_allocation));
  end loop;

  return jsonb_build_object(
    'allocations', v_allocations,
    'expense', to_jsonb(v_expense)
  );
end;
$$;

grant execute on function public.create_expense_with_allocations(
  public.expense_allocation_method,
  numeric,
  text,
  date,
  uuid[]
) to authenticated;
