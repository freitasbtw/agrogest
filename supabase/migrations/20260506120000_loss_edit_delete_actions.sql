-- Add editable loss history actions while keeping animal and lot balances atomic.

drop policy if exists "Users can update their animal losses" on public.animal_losses;
create policy "Users can update their animal losses"
on public.animal_losses for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their animal lot losses" on public.animal_lot_losses;
create policy "Users can update their animal lot losses"
on public.animal_lot_losses for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete their animal losses" on public.animal_losses;
create policy "Users can delete their animal losses"
on public.animal_losses for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can delete their animal lot losses" on public.animal_lot_losses;
create policy "Users can delete their animal lot losses"
on public.animal_lot_losses for delete
to authenticated
using (user_id = (select auth.uid()));

create or replace function public.update_animal_loss(
  p_loss_id uuid,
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
  v_loss public.animal_losses%rowtype;
  v_updated_loss public.animal_losses%rowtype;
  v_updated_animal public.animals%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_loss
  from public.animal_losses
  where id = p_loss_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Baixa nao encontrada.';
  end if;

  update public.animal_losses
  set
    loss_type = p_loss_type,
    occurred_on = p_occurred_on,
    reason = p_reason
  where id = p_loss_id
    and user_id = v_user_id
  returning * into v_updated_loss;

  if v_loss.animal_id is not null then
    update public.animals
    set
      exit_date = p_occurred_on,
      exit_reason = p_reason,
      exit_type = p_loss_type
    where id = v_loss.animal_id
      and user_id = v_user_id
    returning * into v_updated_animal;
  end if;

  return jsonb_build_object(
    'animal', case
      when v_updated_animal.id is null then null
      else to_jsonb(v_updated_animal)
    end,
    'loss', to_jsonb(v_updated_loss),
    'lot', null
  );
end;
$$;

create or replace function public.delete_animal_loss(
  p_loss_id uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_loss public.animal_losses%rowtype;
  v_updated_animal public.animals%rowtype;
  v_updated_lot public.animal_lots%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_loss
  from public.animal_losses
  where id = p_loss_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Baixa nao encontrada.';
  end if;

  if v_loss.animal_id is null then
    raise exception 'Nao e possivel excluir uma baixa sem animal vinculado.';
  end if;

  delete from public.animal_losses
  where id = p_loss_id
    and user_id = v_user_id;

  update public.animals
  set
    exit_date = null,
    exit_reason = null,
    exit_type = null,
    is_active = true
  where id = v_loss.animal_id
    and user_id = v_user_id
  returning * into v_updated_animal;

  if not found then
    raise exception 'Animal da baixa nao encontrado.';
  end if;

  if v_loss.lot_id is not null then
    update public.animal_lots
    set quantity = quantity + 1
    where id = v_loss.lot_id
      and user_id = v_user_id
      and quantity < initial_quantity
    returning * into v_updated_lot;

    if not found then
      raise exception 'Nao foi possivel devolver o saldo ao lote.';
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

create or replace function public.update_animal_lot_loss(
  p_loss_id uuid,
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
  v_delta integer;
  v_loss public.animal_lot_losses%rowtype;
  v_lot public.animal_lots%rowtype;
  v_updated_loss public.animal_lot_losses%rowtype;
  v_updated_lot public.animal_lots%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  if p_quantity <= 0 then
    raise exception 'A quantidade da baixa precisa ser maior que zero.';
  end if;

  select *
  into v_loss
  from public.animal_lot_losses
  where id = p_loss_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Baixa nao encontrada.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = v_loss.lot_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Lote da baixa nao encontrado.';
  end if;

  v_delta := p_quantity - v_loss.quantity;

  if v_delta > 0 and v_lot.quantity < v_delta then
    raise exception 'A quantidade da baixa excede o saldo atual do lote.';
  end if;

  if v_delta < 0 and v_lot.quantity + abs(v_delta) > v_lot.initial_quantity then
    raise exception 'Ajuste da baixa excede a quantidade inicial do lote.';
  end if;

  update public.animal_lots
  set quantity = quantity - v_delta
  where id = v_lot.id
    and user_id = v_user_id
  returning * into v_updated_lot;

  update public.animal_lot_losses
  set
    loss_type = p_loss_type,
    occurred_on = p_occurred_on,
    quantity = p_quantity,
    reason = p_reason
  where id = p_loss_id
    and user_id = v_user_id
  returning * into v_updated_loss;

  return jsonb_build_object(
    'loss', to_jsonb(v_updated_loss),
    'lot', to_jsonb(v_updated_lot)
  );
end;
$$;

create or replace function public.delete_animal_lot_loss(
  p_loss_id uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_loss public.animal_lot_losses%rowtype;
  v_lot public.animal_lots%rowtype;
  v_updated_lot public.animal_lots%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_loss
  from public.animal_lot_losses
  where id = p_loss_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Baixa nao encontrada.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = v_loss.lot_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Lote da baixa nao encontrado.';
  end if;

  if v_lot.quantity + v_loss.quantity > v_lot.initial_quantity then
    raise exception 'Excluir a baixa excede a quantidade inicial do lote.';
  end if;

  delete from public.animal_lot_losses
  where id = p_loss_id
    and user_id = v_user_id;

  update public.animal_lots
  set quantity = quantity + v_loss.quantity
  where id = v_lot.id
    and user_id = v_user_id
  returning * into v_updated_lot;

  return jsonb_build_object(
    'loss', to_jsonb(v_loss),
    'lot', to_jsonb(v_updated_lot)
  );
end;
$$;

revoke all on function public.update_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) from public;
grant execute on function public.update_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) to authenticated;

revoke all on function public.delete_animal_loss(uuid) from public;
grant execute on function public.delete_animal_loss(uuid) to authenticated;

revoke all on function public.update_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) from public;
grant execute on function public.update_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) to authenticated;

revoke all on function public.delete_animal_lot_loss(uuid) from public;
grant execute on function public.delete_animal_lot_loss(uuid) to authenticated;
