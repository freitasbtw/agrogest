alter table private.entries drop constraint entries_kind_check;
alter table private.entries add constraint entries_kind_check check (kind in (
  'pesagem', 'despesa', 'mortalidade', 'venda', 'nota_fiscal', 'manejo',
  'consumo', 'ajuste_estoque', 'transferencia_estoque', 'receita', 'vacinacao'
));

-- Revisões usam o mesmo tipo e a fazenda gravados no registro original.
alter table private.entries add constraint entries_vaccination_identity_check check (
  (kind = 'vacinacao') = coalesce(data->>'kind' = 'vacinacao', false)
  and (kind <> 'vacinacao' or data->>'farmId' is not distinct from farm_id::text)
);

alter function private.validate_entry(jsonb,uuid,uuid) rename to validate_entry_before_vaccination;
revoke all on function private.validate_entry_before_vaccination(jsonb,uuid,uuid) from public, anon, authenticated;

create function private.validate_entry(p_data jsonb, p_operation uuid, p_farm uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  p jsonb := p_data->'payload';
  occurrence text := p_data->>'occurredAt';
  ages constant text[] := array['0-4', '5-12', '13-24', '25-36', '37+'];
  sexes constant text[] := array['macho', 'femea'];
  age text;
  sex text;
  age_counts jsonb;
  quantity numeric;
  total bigint := 0;
begin
  if p_data->>'kind' is distinct from 'vacinacao' then
    perform private.validate_entry_before_vaccination(p_data, p_operation, p_farm);
    return;
  end if;

  if not private.valid_iso_date(occurrence) then raise exception 'Informe uma data válida até hoje.'; end if;
  if occurrence::date > (statement_timestamp() at time zone 'America/Sao_Paulo')::date then
    raise exception 'Informe uma data válida até hoje.';
  end if;
  if nullif(btrim(p_data->>'title'), '') is null or char_length(p_data->>'title') > 120
      or p_data->'amountCents' is distinct from 'null'::jsonb then
    raise exception 'Confira o título e os dados do registro de vacinação.';
  end if;
  if jsonb_typeof(p) is distinct from 'object' or p - array['vaccine', 'batch', 'counts'] <> '{}'::jsonb
      or jsonb_typeof(p->'vaccine') is distinct from 'string' or char_length(p->>'vaccine') > 120
      or jsonb_typeof(p->'batch') is distinct from 'string' or char_length(p->>'batch') > 80
      or jsonb_typeof(p->'counts') is distinct from 'object' or (p->'counts') - ages <> '{}'::jsonb then
    raise exception 'Confira a vacina e as quantidades por faixa etária.';
  end if;

  foreach age in array ages loop
    age_counts := p->'counts'->age;
    if jsonb_typeof(age_counts) is distinct from 'object' or age_counts - sexes <> '{}'::jsonb then
      raise exception 'Confira as quantidades por faixa etária.';
    end if;
    foreach sex in array sexes loop
      if jsonb_typeof(age_counts->sex) is distinct from 'number' then
        raise exception 'Informe uma quantidade inteira por faixa etária.';
      end if;
      quantity := (age_counts->>sex)::numeric;
      if quantity <> trunc(quantity) or quantity not between 0 and 999999 then
        raise exception 'Informe uma quantidade inteira entre 0 e 999.999.';
      end if;
      total := total + quantity::bigint;
    end loop;
  end loop;
  if total = 0 then raise exception 'Registre pelo menos um animal vacinado.'; end if;
end $$;
revoke all on function private.validate_entry(jsonb,uuid,uuid) from public, anon, authenticated;

alter function private.activity_visible(text,jsonb) rename to activity_visible_before_vaccination;
revoke all on function private.activity_visible_before_vaccination(text,jsonb) from public, anon, authenticated;
create function private.activity_visible(p_role text, p_item jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select private.activity_visible_before_vaccination(p_role, p_item)
    or (p_role = 'funcionario' and p_item->'subject'->>'entryKind' = 'vacinacao')
$$;
revoke all on function private.activity_visible(text,jsonb) from public, anon, authenticated;

-- Campos adicionais permitem que APKs anteriores continuem lendo o workspace.
alter function private.workspace() rename to workspace_before_vaccination;
revoke all on function private.workspace_before_vaccination() from public, anon, authenticated;
create function private.workspace() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w jsonb;
begin
  w := private.workspace_before_vaccination();
  return w || jsonb_build_object(
    'entries', coalesce((select jsonb_agg(e.row order by e.position)
      from jsonb_array_elements(w->'entries') with ordinality as e(row, position)
      where e.row->>'kind' is distinct from 'vacinacao'), '[]'::jsonb),
    'vaccinations', coalesce((
      select jsonb_agg(e.data || jsonb_build_object('version', e.version) order by e.created_at desc, e.id)
      from private.entries e join private.memberships m on m.operation_id = e.operation_id
      where m.user_id = (select auth.uid()) and e.kind = 'vacinacao'
    ), '[]'::jsonb),
    'activity', coalesce((select jsonb_agg(a.row order by a.position)
      from jsonb_array_elements(w->'activity') with ordinality as a(row, position)
      where a.row->'subject'->>'entryKind' is distinct from 'vacinacao'), '[]'::jsonb),
    'vaccinationActivity', coalesce((select jsonb_agg(a.row order by a.position)
      from jsonb_array_elements(w->'activity') with ordinality as a(row, position)
      where a.row->'subject'->>'entryKind' = 'vacinacao'), '[]'::jsonb)
  );
end $$;
revoke all on function private.workspace() from public, anon;
grant execute on function private.workspace() to authenticated;
