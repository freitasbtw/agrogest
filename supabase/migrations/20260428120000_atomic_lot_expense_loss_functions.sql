alter table public.animals
add column if not exists lot_id uuid;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'animals'
      and column_name = 'lot_id'
  ) and exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'animal_lots'
  ) then
    if exists (
    select 1
    from information_schema.table_constraints
    where constraint_schema = 'public'
      and table_name = 'animals'
      and constraint_name = 'animals_lot_id_fkey'
    ) then
      alter table public.animals drop constraint animals_lot_id_fkey;
    end if;

    alter table public.animals
      add constraint animals_lot_id_fkey
      foreign key (lot_id)
      references public.animal_lots(id)
      on delete restrict;
  end if;
end;
$$;

create index if not exists animals_user_id_lot_id_idx
on public.animals (user_id, lot_id);

create or replace function public.create_animal_lot_with_animals(
  p_age_range public.animal_lot_age_range,
  p_breed_id uuid,
  p_entry_date date,
  p_entry_type public.animal_lot_entry_type,
  p_entry_weight_kg numeric,
  p_farm_id uuid,
  p_gta text,
  p_health_status public.animal_health_status,
  p_invoice_number text,
  p_name text,
  p_price_per_kg numeric,
  p_quantity integer,
  p_sex public.animal_lot_sex,
  p_species public.animal_species
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_lot public.animal_lots%rowtype;
  v_animals jsonb := '[]'::jsonb;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  if p_farm_id is not null and not exists (
    select 1
    from public.farms
    where id = p_farm_id
      and user_id = v_user_id
  ) then
    raise exception 'Fazenda nao pertence a conta atual.';
  end if;

  if not exists (
    select 1
    from public.animal_breeds
    where id = p_breed_id
      and user_id = v_user_id
      and species = p_species
  ) then
    raise exception 'Raca nao pertence a conta atual ou nao combina com a especie.';
  end if;

  insert into public.animal_lots (
    age_range,
    breed_id,
    entry_date,
    entry_type,
    entry_weight_kg,
    farm_id,
    gta,
    health_status,
    initial_quantity,
    invoice_number,
    name,
    price_per_kg,
    quantity,
    sex,
    species,
    user_id
  )
  values (
    p_age_range,
    p_breed_id,
    p_entry_date,
    p_entry_type,
    p_entry_weight_kg,
    p_farm_id,
    p_gta,
    p_health_status,
    p_quantity,
    p_invoice_number,
    p_name,
    p_price_per_kg,
    p_quantity,
    p_sex,
    p_species,
    v_user_id
  )
  returning * into v_lot;

  with inserted_animals as (
    insert into public.animals (
      age_range,
      breed_id,
      dia,
      entry_date,
      entry_type,
      farm_id,
      gta,
      health_status,
      invoice_number,
      lot_id,
      price_per_kg,
      species,
      tag,
      user_id,
      weight_kg
    )
    select
      p_age_range,
      p_breed_id,
      null,
      p_entry_date,
      p_entry_type,
      p_farm_id,
      p_gta,
      p_health_status,
      p_invoice_number,
      v_lot.id,
      p_price_per_kg,
      p_species,
      coalesce(nullif(left(regexp_replace(trim(p_name), '\s+', '-', 'g'), 72), ''), 'lote')
        || '-' ||
        lpad(series.index::text, 3, '0'),
      v_user_id,
      p_entry_weight_kg
    from generate_series(1, p_quantity) as series(index)
    returning *
  )
  select coalesce(jsonb_agg(to_jsonb(inserted_animals) order by inserted_animals.tag), '[]'::jsonb)
  into v_animals
  from inserted_animals;

  return jsonb_build_object(
    'animals', v_animals,
    'lot', to_jsonb(v_lot)
  );
end;
$$;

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
  v_user_id uuid := (select auth.uid());
  v_expense public.expenses%rowtype;
  v_allocation public.expense_allocations%rowtype;
  v_allocations jsonb := '[]'::jsonb;
  v_lot_basis record;
  v_requested_count integer;
  v_distinct_count integer;
  v_matching_count integer;
  v_total_basis numeric;
  v_amount_cents bigint := round(p_amount * 100)::bigint;
  v_allocated_cents bigint := 0;
  v_cents bigint;
  v_index integer := 0;
begin
  if v_user_id is null then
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

  perform 1
  from public.animal_lots
  where user_id = v_user_id
    and id = any(p_lot_ids)
  for share;

  select count(*), sum(
    case
      when p_allocation_method = 'cabecas' then quantity
      else quantity * entry_weight_kg
    end
  )
  into v_matching_count, v_total_basis
  from public.animal_lots
  where user_id = v_user_id
    and id = any(p_lot_ids);

  if v_matching_count <> v_requested_count then
    raise exception 'Um ou mais lotes nao pertencem a conta atual.';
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
    v_user_id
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
    where user_id = v_user_id
      and id = any(p_lot_ids)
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
      v_user_id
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

create or replace function public.record_animal_loss(
  p_animal_id uuid,
  p_loss_type public.animal_loss_type,
  p_occurred_on date,
  p_reason text
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_animal public.animals%rowtype;
  v_updated_animal public.animals%rowtype;
  v_updated_lot public.animal_lots%rowtype;
  v_loss public.animal_losses%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_animal
  from public.animals
  where id = p_animal_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Animal nao encontrado.';
  end if;

  if not v_animal.is_active then
    raise exception 'Este animal ja foi baixado.';
  end if;

  insert into public.animal_losses (
    animal_id,
    dia,
    loss_type,
    lot_id,
    occurred_on,
    reason,
    tag,
    user_id
  )
  values (
    v_animal.id,
    v_animal.dia,
    p_loss_type,
    v_animal.lot_id,
    p_occurred_on,
    p_reason,
    v_animal.tag,
    v_user_id
  )
  returning * into v_loss;

  update public.animals
  set
    exit_date = p_occurred_on,
    exit_reason = p_reason,
    exit_type = p_loss_type,
    is_active = false
  where id = v_animal.id
    and user_id = v_user_id
  returning * into v_updated_animal;

  if v_animal.lot_id is not null then
    update public.animal_lots
    set quantity = quantity - 1
    where id = v_animal.lot_id
      and user_id = v_user_id
      and quantity > 0
    returning * into v_updated_lot;

    if not found then
      raise exception 'Saldo do lote insuficiente para registrar a baixa.';
    end if;
  end if;

  return jsonb_build_object(
    'animal', to_jsonb(v_updated_animal),
    'loss', to_jsonb(v_loss),
    'lot', case
      when v_updated_lot.id is null then null
      else to_jsonb(v_updated_lot)
    end
  );
end;
$$;

create or replace function public.record_animal_lot_loss(
  p_lot_id uuid,
  p_loss_type public.animal_loss_type,
  p_occurred_on date,
  p_quantity integer,
  p_reason text
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_lot public.animal_lots%rowtype;
  v_updated_lot public.animal_lots%rowtype;
  v_loss public.animal_lot_losses%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = p_lot_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Lote nao encontrado.';
  end if;

  if p_quantity > v_lot.quantity then
    raise exception 'A quantidade da baixa excede o saldo atual do lote.';
  end if;

  insert into public.animal_lot_losses (
    loss_type,
    lot_id,
    occurred_on,
    quantity,
    reason,
    user_id
  )
  values (
    p_loss_type,
    v_lot.id,
    p_occurred_on,
    p_quantity,
    p_reason,
    v_user_id
  )
  returning * into v_loss;

  update public.animal_lots
  set quantity = quantity - p_quantity
  where id = v_lot.id
    and user_id = v_user_id
  returning * into v_updated_lot;

  return jsonb_build_object(
    'loss', to_jsonb(v_loss),
    'lot', to_jsonb(v_updated_lot)
  );
end;
$$;

revoke all on function public.create_animal_lot_with_animals(
  public.animal_lot_age_range,
  uuid,
  date,
  public.animal_lot_entry_type,
  numeric,
  uuid,
  text,
  public.animal_health_status,
  text,
  text,
  numeric,
  integer,
  public.animal_lot_sex,
  public.animal_species
) from public;
grant execute on function public.create_animal_lot_with_animals(
  public.animal_lot_age_range,
  uuid,
  date,
  public.animal_lot_entry_type,
  numeric,
  uuid,
  text,
  public.animal_health_status,
  text,
  text,
  numeric,
  integer,
  public.animal_lot_sex,
  public.animal_species
) to authenticated;

revoke all on function public.create_expense_with_allocations(
  public.expense_allocation_method,
  numeric,
  text,
  date,
  uuid[]
) from public;
grant execute on function public.create_expense_with_allocations(
  public.expense_allocation_method,
  numeric,
  text,
  date,
  uuid[]
) to authenticated;

revoke all on function public.record_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) from public;
grant execute on function public.record_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) to authenticated;

revoke all on function public.record_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) from public;
grant execute on function public.record_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) to authenticated;
