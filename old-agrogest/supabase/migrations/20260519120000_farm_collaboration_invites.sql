-- Farm collaboration: invitations, accepted members and permission-aware RLS.

create or replace function public.valid_farm_permission_scopes(p_scopes text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    (
      select bool_and(scope = any(array[
        'dashboard',
        'analytics',
        'farms',
        'animals',
        'losses',
        'expenses',
        'sales',
        'settings',
        'audit'
      ]::text[]))
      from unnest(coalesce(p_scopes, '{}'::text[])) as selected(scope)
    ),
    true
  );
$$;

create or replace function public.valid_farm_write_permission_scopes(p_scopes text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    (
      select bool_and(scope = any(array[
        'farms',
        'animals',
        'losses',
        'expenses',
        'sales',
        'settings'
      ]::text[]))
      from unnest(coalesce(p_scopes, '{}'::text[])) as selected(scope)
    ),
    true
  );
$$;

create table if not exists public.farm_members (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text,
  role text not null default 'member' check (role in ('owner', 'member')),
  read_permissions text[] not null default '{}'::text[]
    check (public.valid_farm_permission_scopes(read_permissions)),
  write_permissions text[] not null default '{}'::text[]
    check (
      public.valid_farm_permission_scopes(write_permissions)
      and public.valid_farm_write_permission_scopes(write_permissions)
      and write_permissions <@ read_permissions
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint farm_members_farm_user_unique unique (farm_id, user_id),
  constraint farm_members_owner_consistency check (
    (role = 'owner' and owner_user_id = user_id)
    or role = 'member'
  )
);

create table if not exists public.farm_invitations (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  invited_email text not null check (invited_email = lower(invited_email)),
  token_hash text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'revoked')),
  read_permissions text[] not null
    check (public.valid_farm_permission_scopes(read_permissions)),
  write_permissions text[] not null default '{}'::text[]
    check (
      public.valid_farm_permission_scopes(write_permissions)
      and public.valid_farm_write_permission_scopes(write_permissions)
      and write_permissions <@ read_permissions
    ),
  invited_by uuid not null references auth.users(id) on delete cascade,
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists farm_members_user_id_idx
  on public.farm_members (user_id);
create index if not exists farm_members_owner_user_id_idx
  on public.farm_members (owner_user_id);
create index if not exists farm_members_farm_id_idx
  on public.farm_members (farm_id);
create index if not exists farm_invitations_farm_id_status_idx
  on public.farm_invitations (farm_id, status, created_at desc);
create index if not exists farm_invitations_invited_email_status_idx
  on public.farm_invitations (invited_email, status);

drop trigger if exists farm_members_set_updated_at on public.farm_members;
create trigger farm_members_set_updated_at
before update on public.farm_members
for each row execute function public.set_updated_at();

drop trigger if exists farm_invitations_set_updated_at on public.farm_invitations;
create trigger farm_invitations_set_updated_at
before update on public.farm_invitations
for each row execute function public.set_updated_at();

alter table public.activity_logs
  add column if not exists actor_user_id uuid references auth.users(id) on delete set null,
  add column if not exists farm_id uuid references public.farms(id) on delete set null;

create index if not exists activity_logs_farm_id_created_at_idx
  on public.activity_logs (farm_id, created_at desc);
create index if not exists activity_logs_actor_user_id_created_at_idx
  on public.activity_logs (actor_user_id, created_at desc);

insert into public.farm_members (
  farm_id,
  owner_user_id,
  user_id,
  email,
  role,
  read_permissions,
  write_permissions
)
select
  farms.id,
  farms.user_id,
  farms.user_id,
  lower(auth_users.email),
  'owner',
  array[
    'dashboard',
    'analytics',
    'farms',
    'animals',
    'losses',
    'expenses',
    'sales',
    'settings',
    'audit'
  ]::text[],
  array[
    'farms',
    'animals',
    'losses',
    'expenses',
    'sales',
    'settings'
  ]::text[]
from public.farms
left join auth.users as auth_users on auth_users.id = farms.user_id
on conflict (farm_id, user_id) do update
set
  owner_user_id = excluded.owner_user_id,
  email = excluded.email,
  role = 'owner',
  read_permissions = excluded.read_permissions,
  write_permissions = excluded.write_permissions,
  updated_at = now();

create or replace function public.ensure_farm_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  select lower(email)
  into v_email
  from auth.users
  where id = new.user_id;

  insert into public.farm_members (
    farm_id,
    owner_user_id,
    user_id,
    email,
    role,
    read_permissions,
    write_permissions
  )
  values (
    new.id,
    new.user_id,
    new.user_id,
    v_email,
    'owner',
    array[
      'dashboard',
      'analytics',
      'farms',
      'animals',
      'losses',
      'expenses',
      'sales',
      'settings',
      'audit'
    ]::text[],
    array[
      'farms',
      'animals',
      'losses',
      'expenses',
      'sales',
      'settings'
    ]::text[]
  )
  on conflict (farm_id, user_id) do update
  set
    owner_user_id = excluded.owner_user_id,
    email = excluded.email,
    role = 'owner',
    read_permissions = excluded.read_permissions,
    write_permissions = excluded.write_permissions,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists farms_ensure_owner_member on public.farms;
create trigger farms_ensure_owner_member
after insert on public.farms
for each row execute function public.ensure_farm_owner_member();

create or replace function public.current_auth_email()
returns text
language sql
stable
set search_path = ''
as $$
  select lower(coalesce(nullif(auth.jwt() ->> 'email', ''), ''));
$$;

create or replace function public.farm_owner_user_id(p_farm_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select farms.user_id
  from public.farms
  where farms.id = p_farm_id;
$$;

create or replace function public.lot_owner_user_id(p_lot_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select animal_lots.user_id
  from public.animal_lots
  where animal_lots.id = p_lot_id;
$$;

create or replace function public.lot_farm_id(p_lot_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select animal_lots.farm_id
  from public.animal_lots
  where animal_lots.id = p_lot_id;
$$;

create or replace function public.animal_farm_id(p_animal_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(animals.farm_id, animal_lots.farm_id)
  from public.animals
  left join public.animal_lots on animal_lots.id = animals.lot_id
  where animals.id = p_animal_id;
$$;

create or replace function public.animal_owner_user_id(p_animal_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select animals.user_id
  from public.animals
  where animals.id = p_animal_id;
$$;

create or replace function public.user_can_read_farm(
  p_farm_id uuid,
  p_scope text default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_farm_id is not null
    and (
      exists (
        select 1
        from public.farms
        where farms.id = p_farm_id
          and farms.user_id = (select auth.uid())
      )
      or exists (
        select 1
        from public.farm_members
        where farm_members.farm_id = p_farm_id
          and farm_members.user_id = (select auth.uid())
          and (
            farm_members.role = 'owner'
            or (
              p_scope is null
              and cardinality(farm_members.read_permissions) > 0
            )
            or p_scope = any(farm_members.read_permissions)
          )
      )
    );
$$;

create or replace function public.user_can_write_farm(
  p_farm_id uuid,
  p_scope text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_farm_id is not null
    and (
      exists (
        select 1
        from public.farms
        where farms.id = p_farm_id
          and farms.user_id = (select auth.uid())
      )
      or exists (
        select 1
        from public.farm_members
        where farm_members.farm_id = p_farm_id
          and farm_members.user_id = (select auth.uid())
          and (
            farm_members.role = 'owner'
            or p_scope = any(farm_members.write_permissions)
          )
      )
    );
$$;

create or replace function public.user_can_read_owner_data(
  p_owner_user_id uuid,
  p_scope text default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_owner_user_id = (select auth.uid())
    or exists (
      select 1
      from public.farm_members
      where farm_members.owner_user_id = p_owner_user_id
        and farm_members.user_id = (select auth.uid())
        and (
          farm_members.role = 'owner'
          or (
            p_scope is null
            and cardinality(farm_members.read_permissions) > 0
          )
          or p_scope = any(farm_members.read_permissions)
        )
    );
$$;

create or replace function public.user_can_write_owner_data(
  p_owner_user_id uuid,
  p_scope text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_owner_user_id = (select auth.uid())
    or exists (
      select 1
      from public.farm_members
      where farm_members.owner_user_id = p_owner_user_id
        and farm_members.user_id = (select auth.uid())
        and (
          farm_members.role = 'owner'
          or p_scope = any(farm_members.write_permissions)
        )
    );
$$;

create or replace function public.user_can_read_lot(
  p_lot_id uuid,
  p_scope text default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.user_can_read_farm(public.lot_farm_id(p_lot_id), p_scope), false);
$$;

create or replace function public.user_can_write_lot(
  p_lot_id uuid,
  p_scope text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.user_can_write_farm(public.lot_farm_id(p_lot_id), p_scope), false);
$$;

create or replace function public.user_can_read_animal(
  p_animal_id uuid,
  p_scope text default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.user_can_read_farm(public.animal_farm_id(p_animal_id), p_scope), false);
$$;

create or replace function public.user_can_write_animal(
  p_animal_id uuid,
  p_scope text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.user_can_write_farm(public.animal_farm_id(p_animal_id), p_scope), false);
$$;

create or replace function public.user_can_read_expense(
  p_expense_id uuid,
  p_scope text default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.expense_allocations
    join public.animal_lots on animal_lots.id = expense_allocations.lot_id
    where expense_allocations.expense_id = p_expense_id
      and public.user_can_read_farm(animal_lots.farm_id, p_scope)
  );
$$;

create or replace function public.user_can_write_expense(
  p_expense_id uuid,
  p_scope text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.expense_allocations
    join public.animal_lots on animal_lots.id = expense_allocations.lot_id
    where expense_allocations.expense_id = p_expense_id
      and public.user_can_write_farm(animal_lots.farm_id, p_scope)
  );
$$;

create or replace function public.accept_farm_invitation(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text := public.current_auth_email();
  v_invitation public.farm_invitations%rowtype;
  v_member public.farm_members%rowtype;
  v_farm public.farms%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  if v_email = '' then
    raise exception 'Nao foi possivel identificar o e-mail da sessao.';
  end if;

  select *
  into v_invitation
  from public.farm_invitations
  where token_hash = p_token_hash
    and status = 'pending'
    and revoked_at is null
    and expires_at > now()
  for update;

  if not found then
    raise exception 'Convite invalido, expirado ou revogado.';
  end if;

  if v_invitation.invited_email <> v_email then
    raise exception 'Este convite foi enviado para outro e-mail.';
  end if;

  select *
  into v_farm
  from public.farms
  where id = v_invitation.farm_id;

  if not found then
    raise exception 'Fazenda do convite nao foi encontrada.';
  end if;

  insert into public.farm_members (
    farm_id,
    owner_user_id,
    user_id,
    email,
    role,
    read_permissions,
    write_permissions
  )
  values (
    v_invitation.farm_id,
    v_invitation.owner_user_id,
    v_user_id,
    v_email,
    'member',
    v_invitation.read_permissions,
    v_invitation.write_permissions
  )
  on conflict (farm_id, user_id) do update
  set
    email = excluded.email,
    role = 'member',
    read_permissions = excluded.read_permissions,
    write_permissions = excluded.write_permissions,
    updated_at = now()
  returning * into v_member;

  update public.farm_invitations
  set
    status = 'accepted',
    accepted_by = v_user_id,
    accepted_at = now(),
    updated_at = now()
  where id = v_invitation.id;

  return jsonb_build_object(
    'farm', to_jsonb(v_farm),
    'member', to_jsonb(v_member)
  );
end;
$$;

alter table public.farm_members enable row level security;
alter table public.farm_invitations enable row level security;

drop policy if exists "Owners and members can view farm members" on public.farm_members;
create policy "Owners and members can view farm members"
on public.farm_members for select
to authenticated
using (
  user_id = (select auth.uid())
  or owner_user_id = (select auth.uid())
  or public.user_can_read_farm(farm_id, 'farms')
);

drop policy if exists "Owners can create farm members" on public.farm_members;
create policy "Owners can create farm members"
on public.farm_members for insert
to authenticated
with check (owner_user_id = (select auth.uid()));

drop policy if exists "Owners can update farm members" on public.farm_members;
create policy "Owners can update farm members"
on public.farm_members for update
to authenticated
using (owner_user_id = (select auth.uid()))
with check (owner_user_id = (select auth.uid()));

drop policy if exists "Owners can delete farm members" on public.farm_members;
create policy "Owners can delete farm members"
on public.farm_members for delete
to authenticated
using (owner_user_id = (select auth.uid()) and role <> 'owner');

drop policy if exists "Owners and invitees can view invitations" on public.farm_invitations;
create policy "Owners and invitees can view invitations"
on public.farm_invitations for select
to authenticated
using (
  owner_user_id = (select auth.uid())
  or (
    invited_email = public.current_auth_email()
    and status = 'pending'
    and revoked_at is null
    and expires_at > now()
  )
);

drop policy if exists "Owners can create invitations" on public.farm_invitations;
create policy "Owners can create invitations"
on public.farm_invitations for insert
to authenticated
with check (
  owner_user_id = (select auth.uid())
  and invited_by = (select auth.uid())
  and public.farm_owner_user_id(farm_id) = (select auth.uid())
);

drop policy if exists "Owners can update invitations" on public.farm_invitations;
create policy "Owners can update invitations"
on public.farm_invitations for update
to authenticated
using (owner_user_id = (select auth.uid()))
with check (owner_user_id = (select auth.uid()));

drop policy if exists "Owners can delete invitations" on public.farm_invitations;
create policy "Owners can delete invitations"
on public.farm_invitations for delete
to authenticated
using (owner_user_id = (select auth.uid()));

drop policy if exists "Users can read their farms" on public.farms;
create policy "Users can read their farms"
on public.farms for select
to authenticated
using (user_id = (select auth.uid()) or public.user_can_read_farm(id));

drop policy if exists "Users can update their farms" on public.farms;
create policy "Users can update their farms"
on public.farms for update
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_farm(id, 'farms'))
with check (user_id = (select auth.uid()) or public.user_can_write_farm(id, 'farms'));

drop policy if exists "Users can delete their farms" on public.farms;
create policy "Users can delete their farms"
on public.farms for delete
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_farm(id, 'farms'));

drop policy if exists "Users can read their animal breeds" on public.animal_breeds;
create policy "Users can read their animal breeds"
on public.animal_breeds for select
to authenticated
using (user_id = (select auth.uid()) or public.user_can_read_owner_data(user_id));

drop policy if exists "Users can create their animal breeds" on public.animal_breeds;
create policy "Users can create their animal breeds"
on public.animal_breeds for insert
to authenticated
with check (
  user_id = (select auth.uid())
  or public.user_can_write_owner_data(user_id, 'settings')
);

drop policy if exists "Users can update their animal breeds" on public.animal_breeds;
create policy "Users can update their animal breeds"
on public.animal_breeds for update
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_write_owner_data(user_id, 'settings')
)
with check (
  user_id = (select auth.uid())
  or public.user_can_write_owner_data(user_id, 'settings')
);

drop policy if exists "Users can delete their animal breeds" on public.animal_breeds;
create policy "Users can delete their animal breeds"
on public.animal_breeds for delete
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_write_owner_data(user_id, 'settings')
);

drop policy if exists "Users can read their animal lots" on public.animal_lots;
create policy "Users can read their animal lots"
on public.animal_lots for select
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_read_farm(farm_id)
);

drop policy if exists "Users can create their animal lots" on public.animal_lots;
create policy "Users can create their animal lots"
on public.animal_lots for insert
to authenticated
with check (
  (
    user_id = (select auth.uid())
    and (
      farm_id is null
      or public.farm_owner_user_id(farm_id) = (select auth.uid())
    )
  )
  or (
    farm_id is not null
    and public.farm_owner_user_id(farm_id) = user_id
    and public.user_can_write_farm(farm_id, 'animals')
  )
);

drop policy if exists "Users can update their animal lots" on public.animal_lots;
create policy "Users can update their animal lots"
on public.animal_lots for update
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_write_farm(farm_id, 'animals')
)
with check (
  (
    user_id = (select auth.uid())
    and (
      farm_id is null
      or public.farm_owner_user_id(farm_id) = (select auth.uid())
    )
  )
  or (
    farm_id is not null
    and public.farm_owner_user_id(farm_id) = user_id
    and public.user_can_write_farm(farm_id, 'animals')
  )
);

drop policy if exists "Users can delete their animal lots" on public.animal_lots;
create policy "Users can delete their animal lots"
on public.animal_lots for delete
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_write_farm(farm_id, 'animals')
);

drop policy if exists "Users can read their animals" on public.animals;
create policy "Users can read their animals"
on public.animals for select
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_read_farm(farm_id)
  or public.user_can_read_lot(lot_id)
);

drop policy if exists "Users can create their animals" on public.animals;
create policy "Users can create their animals"
on public.animals for insert
to authenticated
with check (
  (
    user_id = (select auth.uid())
    and (
      farm_id is null
      or public.farm_owner_user_id(farm_id) = (select auth.uid())
    )
  )
  or (
    farm_id is not null
    and public.farm_owner_user_id(farm_id) = user_id
    and public.user_can_write_farm(farm_id, 'animals')
  )
  or (
    lot_id is not null
    and public.lot_owner_user_id(lot_id) = user_id
    and public.user_can_write_lot(lot_id, 'animals')
  )
);

drop policy if exists "Users can update their animals" on public.animals;
create policy "Users can update their animals"
on public.animals for update
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_write_farm(farm_id, 'animals')
  or public.user_can_write_lot(lot_id, 'animals')
)
with check (
  (
    user_id = (select auth.uid())
    and (
      farm_id is null
      or public.farm_owner_user_id(farm_id) = (select auth.uid())
    )
  )
  or (
    farm_id is not null
    and public.farm_owner_user_id(farm_id) = user_id
    and public.user_can_write_farm(farm_id, 'animals')
  )
  or (
    lot_id is not null
    and public.lot_owner_user_id(lot_id) = user_id
    and public.user_can_write_lot(lot_id, 'animals')
  )
);

drop policy if exists "Users can delete their animals" on public.animals;
create policy "Users can delete their animals"
on public.animals for delete
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_write_farm(farm_id, 'animals')
  or public.user_can_write_lot(lot_id, 'animals')
);

drop policy if exists "Users can read their animal lot losses" on public.animal_lot_losses;
create policy "Users can read their animal lot losses"
on public.animal_lot_losses for select
to authenticated
using (user_id = (select auth.uid()) or public.user_can_read_lot(lot_id));

drop policy if exists "Users can create their animal lot losses" on public.animal_lot_losses;
create policy "Users can create their animal lot losses"
on public.animal_lot_losses for insert
to authenticated
with check (
  user_id = (select auth.uid())
  or (public.lot_owner_user_id(lot_id) = user_id and public.user_can_write_lot(lot_id, 'losses'))
);

drop policy if exists "Users can update their animal lot losses" on public.animal_lot_losses;
create policy "Users can update their animal lot losses"
on public.animal_lot_losses for update
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_lot(lot_id, 'losses'))
with check (
  user_id = (select auth.uid())
  or (public.lot_owner_user_id(lot_id) = user_id and public.user_can_write_lot(lot_id, 'losses'))
);

drop policy if exists "Users can delete their animal lot losses" on public.animal_lot_losses;
create policy "Users can delete their animal lot losses"
on public.animal_lot_losses for delete
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_lot(lot_id, 'losses'));

drop policy if exists "Users can read their animal losses" on public.animal_losses;
create policy "Users can read their animal losses"
on public.animal_losses for select
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_read_animal(animal_id)
  or public.user_can_read_lot(lot_id)
);

drop policy if exists "Users can create their animal losses" on public.animal_losses;
create policy "Users can create their animal losses"
on public.animal_losses for insert
to authenticated
with check (
  user_id = (select auth.uid())
  or (
    animal_id is not null
    and public.animal_owner_user_id(animal_id) = user_id
    and public.user_can_write_animal(animal_id, 'losses')
  )
  or (
    lot_id is not null
    and public.lot_owner_user_id(lot_id) = user_id
    and public.user_can_write_lot(lot_id, 'losses')
  )
);

drop policy if exists "Users can update their animal losses" on public.animal_losses;
create policy "Users can update their animal losses"
on public.animal_losses for update
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_write_animal(animal_id, 'losses')
  or public.user_can_write_lot(lot_id, 'losses')
)
with check (
  user_id = (select auth.uid())
  or (
    animal_id is not null
    and public.animal_owner_user_id(animal_id) = user_id
    and public.user_can_write_animal(animal_id, 'losses')
  )
  or (
    lot_id is not null
    and public.lot_owner_user_id(lot_id) = user_id
    and public.user_can_write_lot(lot_id, 'losses')
  )
);

drop policy if exists "Users can delete their animal losses" on public.animal_losses;
create policy "Users can delete their animal losses"
on public.animal_losses for delete
to authenticated
using (
  user_id = (select auth.uid())
  or public.user_can_write_animal(animal_id, 'losses')
  or public.user_can_write_lot(lot_id, 'losses')
);

drop policy if exists "Users can read their expenses" on public.expenses;
create policy "Users can read their expenses"
on public.expenses for select
to authenticated
using (user_id = (select auth.uid()) or public.user_can_read_expense(id));

drop policy if exists "Users can create their expenses" on public.expenses;
create policy "Users can create their expenses"
on public.expenses for insert
to authenticated
with check (
  user_id = (select auth.uid())
  or public.user_can_write_owner_data(user_id, 'expenses')
);

drop policy if exists "Users can update their expenses" on public.expenses;
create policy "Users can update their expenses"
on public.expenses for update
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_expense(id, 'expenses'))
with check (
  user_id = (select auth.uid())
  or public.user_can_write_owner_data(user_id, 'expenses')
);

drop policy if exists "Users can delete their expenses" on public.expenses;
create policy "Users can delete their expenses"
on public.expenses for delete
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_expense(id, 'expenses'));

drop policy if exists "Users can read their expense allocations" on public.expense_allocations;
create policy "Users can read their expense allocations"
on public.expense_allocations for select
to authenticated
using (user_id = (select auth.uid()) or public.user_can_read_lot(lot_id));

drop policy if exists "Users can create their expense allocations" on public.expense_allocations;
create policy "Users can create their expense allocations"
on public.expense_allocations for insert
to authenticated
with check (
  user_id = (select auth.uid())
  or (
    public.lot_owner_user_id(lot_id) = user_id
    and public.user_can_write_lot(lot_id, 'expenses')
  )
);

drop policy if exists "Users can delete their expense allocations" on public.expense_allocations;
create policy "Users can delete their expense allocations"
on public.expense_allocations for delete
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_lot(lot_id, 'expenses'));

drop policy if exists "Users can read their lot sales" on public.lot_sales;
create policy "Users can read their lot sales"
on public.lot_sales for select
to authenticated
using (user_id = (select auth.uid()) or public.user_can_read_lot(lot_id));

drop policy if exists "Users can create their lot sales" on public.lot_sales;
create policy "Users can create their lot sales"
on public.lot_sales for insert
to authenticated
with check (
  user_id = (select auth.uid())
  or (
    public.lot_owner_user_id(lot_id) = user_id
    and public.user_can_write_lot(lot_id, 'sales')
  )
);

drop policy if exists "Users can update their lot sales" on public.lot_sales;
create policy "Users can update their lot sales"
on public.lot_sales for update
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_lot(lot_id, 'sales'))
with check (
  user_id = (select auth.uid())
  or (
    public.lot_owner_user_id(lot_id) = user_id
    and public.user_can_write_lot(lot_id, 'sales')
  )
);

drop policy if exists "Users can delete their lot sales" on public.lot_sales;
create policy "Users can delete their lot sales"
on public.lot_sales for delete
to authenticated
using (user_id = (select auth.uid()) or public.user_can_write_lot(lot_id, 'sales'));

drop policy if exists "Users can view their own logs" on public.activity_logs;
create policy "Users can view their own logs"
on public.activity_logs for select
to authenticated
using (
  user_id = (select auth.uid())
  or actor_user_id = (select auth.uid())
  or public.user_can_read_farm(farm_id, 'audit')
);

drop policy if exists "Users can insert their own logs" on public.activity_logs;
create policy "Users can insert their own logs"
on public.activity_logs for insert
to authenticated
with check (
  user_id = (select auth.uid())
  or actor_user_id = (select auth.uid())
);

drop policy if exists "Users can delete their activity logs" on public.activity_logs;
create policy "Users can delete their activity logs"
on public.activity_logs for delete
to authenticated
using (user_id = (select auth.uid()));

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
  v_actor_user_id uuid := (select auth.uid());
  v_owner_user_id uuid := v_actor_user_id;
  v_lot public.animal_lots%rowtype;
  v_animals jsonb := '[]'::jsonb;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  if p_farm_id is not null then
    select user_id
    into v_owner_user_id
    from public.farms
    where id = p_farm_id;

    if v_owner_user_id is null then
      raise exception 'Fazenda nao encontrada.';
    end if;

    if not public.user_can_write_farm(p_farm_id, 'animals') then
      raise exception 'Sem permissao para cadastrar animais nesta fazenda.';
    end if;
  end if;

  if not exists (
    select 1
    from public.animal_breeds
    where id = p_breed_id
      and user_id = v_owner_user_id
      and species = p_species
  ) then
    raise exception 'Raca nao pertence a conta da fazenda ou nao combina com a especie.';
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
    v_owner_user_id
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
      v_owner_user_id,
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
    min(user_id),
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
  v_actor_user_id uuid := (select auth.uid());
  v_animal public.animals%rowtype;
  v_updated_animal public.animals%rowtype;
  v_updated_lot public.animal_lots%rowtype;
  v_loss public.animal_losses%rowtype;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_animal
  from public.animals
  where id = p_animal_id
  for update;

  if not found then
    raise exception 'Animal nao encontrado.';
  end if;

  if not (
    (
      v_animal.user_id = v_actor_user_id
      and v_animal.farm_id is null
      and v_animal.lot_id is null
    )
    or public.user_can_write_animal(v_animal.id, 'losses')
    or (
      v_animal.lot_id is not null
      and public.user_can_write_lot(v_animal.lot_id, 'losses')
    )
  ) then
    raise exception 'Sem permissao para registrar baixa neste animal.';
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
    v_animal.user_id
  )
  returning * into v_loss;

  update public.animals
  set
    exit_date = p_occurred_on,
    exit_reason = p_reason,
    exit_type = p_loss_type,
    is_active = false
  where id = v_animal.id
    and user_id = v_animal.user_id
  returning * into v_updated_animal;

  if v_animal.lot_id is not null then
    update public.animal_lots
    set quantity = quantity - 1
    where id = v_animal.lot_id
      and user_id = v_animal.user_id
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
  v_actor_user_id uuid := (select auth.uid());
  v_lot public.animal_lots%rowtype;
  v_updated_lot public.animal_lots%rowtype;
  v_loss public.animal_lot_losses%rowtype;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = p_lot_id
  for update;

  if not found then
    raise exception 'Lote nao encontrado.';
  end if;

  if not (
    (
      v_lot.user_id = v_actor_user_id
      and v_lot.farm_id is null
    )
    or public.user_can_write_lot(v_lot.id, 'losses')
  ) then
    raise exception 'Sem permissao para registrar baixa neste lote.';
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
    v_lot.user_id
  )
  returning * into v_loss;

  update public.animal_lots
  set quantity = quantity - p_quantity
  where id = v_lot.id
    and user_id = v_lot.user_id
  returning * into v_updated_lot;

  return jsonb_build_object(
    'loss', to_jsonb(v_loss),
    'lot', to_jsonb(v_updated_lot)
  );
end;
$$;

create or replace function public.record_lot_sale(
  p_average_weight_kg numeric,
  p_buyer_name text,
  p_disclassification_discount numeric,
  p_lot_id uuid,
  p_price_per_arroba numeric,
  p_quantity_sold integer,
  p_sale_date date
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_actor_user_id uuid := (select auth.uid());
  v_lot public.animal_lots%rowtype;
  v_updated_lot public.animal_lots%rowtype;
  v_sale public.lot_sales%rowtype;
  v_gross_revenue numeric;
  v_funrural_amount numeric;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = p_lot_id
  for update;

  if not found then
    raise exception 'Lote nao encontrado para a conta atual.';
  end if;

  if not (
    (
      v_lot.user_id = v_actor_user_id
      and v_lot.farm_id is null
    )
    or public.user_can_write_lot(v_lot.id, 'sales')
  ) then
    raise exception 'Sem permissao para vender este lote.';
  end if;

  if v_lot.quantity <= 0 then
    raise exception 'O lote selecionado nao possui saldo de animais.';
  end if;

  if p_quantity_sold is null or p_quantity_sold <= 0 then
    raise exception 'A quantidade vendida deve ser maior que zero.';
  end if;

  if p_quantity_sold > v_lot.quantity then
    raise exception 'A quantidade vendida nao pode superar o saldo do lote.';
  end if;

  v_gross_revenue :=
    (p_quantity_sold * p_average_weight_kg * p_price_per_arroba) / 15;
  v_funrural_amount := v_gross_revenue * 0.0163;

  if p_disclassification_discount > v_gross_revenue - v_funrural_amount then
    raise exception 'O desconto por desclassificacao nao pode superar o valor apos Funrural.';
  end if;

  insert into public.lot_sales (
    average_weight_kg,
    buyer_name,
    disclassification_discount,
    lot_id,
    price_per_arroba,
    quantity_sold,
    sale_date,
    user_id
  )
  values (
    p_average_weight_kg,
    p_buyer_name,
    p_disclassification_discount,
    v_lot.id,
    p_price_per_arroba,
    p_quantity_sold,
    p_sale_date,
    v_lot.user_id
  )
  returning * into v_sale;

  update public.animal_lots
  set quantity = quantity - p_quantity_sold
  where id = v_lot.id
    and user_id = v_lot.user_id
  returning * into v_updated_lot;

  return jsonb_build_object(
    'lot', to_jsonb(v_updated_lot),
    'sale', to_jsonb(v_sale)
  );
end;
$$;

create or replace function public.undo_lot_sale(p_sale_id uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_actor_user_id uuid := (select auth.uid());
  v_lot public.animal_lots%rowtype;
  v_updated_lot public.animal_lots%rowtype;
  v_sale public.lot_sales%rowtype;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_sale
  from public.lot_sales
  where id = p_sale_id
  for update;

  if not found then
    raise exception 'Venda nao encontrada para a conta atual.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = v_sale.lot_id
  for update;

  if not found then
    raise exception 'Lote da venda nao encontrado para a conta atual.';
  end if;

  if not (
    (
      v_lot.user_id = v_actor_user_id
      and v_lot.farm_id is null
    )
    or public.user_can_write_lot(v_lot.id, 'sales')
  ) then
    raise exception 'Sem permissao para desfazer esta venda.';
  end if;

  if v_lot.quantity + v_sale.quantity_sold > v_lot.initial_quantity then
    raise exception 'O saldo do lote nao pode ultrapassar a quantidade inicial.';
  end if;

  delete from public.lot_sales
  where id = v_sale.id
    and user_id = v_lot.user_id;

  update public.animal_lots
  set quantity = quantity + v_sale.quantity_sold
  where id = v_lot.id
    and user_id = v_lot.user_id
  returning * into v_updated_lot;

  return jsonb_build_object(
    'lot', to_jsonb(v_updated_lot),
    'sale', to_jsonb(v_sale)
  );
end;
$$;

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
  v_actor_user_id uuid := (select auth.uid());
  v_loss public.animal_losses%rowtype;
  v_updated_loss public.animal_losses%rowtype;
  v_updated_animal public.animals%rowtype;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_loss
  from public.animal_losses
  where id = p_loss_id
  for update;

  if not found then
    raise exception 'Baixa nao encontrada.';
  end if;

  if not (
    (
      v_loss.user_id = v_actor_user_id
      and v_loss.animal_id is null
      and v_loss.lot_id is null
    )
    or (
      v_loss.animal_id is not null
      and public.user_can_write_animal(v_loss.animal_id, 'losses')
    )
    or (
      v_loss.lot_id is not null
      and public.user_can_write_lot(v_loss.lot_id, 'losses')
    )
  ) then
    raise exception 'Sem permissao para alterar esta baixa.';
  end if;

  update public.animal_losses
  set
    loss_type = p_loss_type,
    occurred_on = p_occurred_on,
    reason = p_reason
  where id = p_loss_id
    and user_id = v_loss.user_id
  returning * into v_updated_loss;

  if v_loss.animal_id is not null then
    update public.animals
    set
      exit_date = p_occurred_on,
      exit_reason = p_reason,
      exit_type = p_loss_type
    where id = v_loss.animal_id
      and user_id = v_loss.user_id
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
  v_actor_user_id uuid := (select auth.uid());
  v_loss public.animal_losses%rowtype;
  v_updated_animal public.animals%rowtype;
  v_updated_lot public.animal_lots%rowtype;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_loss
  from public.animal_losses
  where id = p_loss_id
  for update;

  if not found then
    raise exception 'Baixa nao encontrada.';
  end if;

  if not (
    (
      v_loss.user_id = v_actor_user_id
      and v_loss.animal_id is null
      and v_loss.lot_id is null
    )
    or (
      v_loss.animal_id is not null
      and public.user_can_write_animal(v_loss.animal_id, 'losses')
    )
    or (
      v_loss.lot_id is not null
      and public.user_can_write_lot(v_loss.lot_id, 'losses')
    )
  ) then
    raise exception 'Sem permissao para excluir esta baixa.';
  end if;

  if v_loss.animal_id is null then
    raise exception 'Nao e possivel excluir uma baixa sem animal vinculado.';
  end if;

  delete from public.animal_losses
  where id = p_loss_id
    and user_id = v_loss.user_id;

  update public.animals
  set
    exit_date = null,
    exit_reason = null,
    exit_type = null,
    is_active = true
  where id = v_loss.animal_id
    and user_id = v_loss.user_id
  returning * into v_updated_animal;

  if not found then
    raise exception 'Animal da baixa nao encontrado.';
  end if;

  if v_loss.lot_id is not null then
    update public.animal_lots
    set quantity = quantity + 1
    where id = v_loss.lot_id
      and user_id = v_loss.user_id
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
  v_actor_user_id uuid := (select auth.uid());
  v_delta integer;
  v_loss public.animal_lot_losses%rowtype;
  v_lot public.animal_lots%rowtype;
  v_updated_loss public.animal_lot_losses%rowtype;
  v_updated_lot public.animal_lots%rowtype;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  if p_quantity <= 0 then
    raise exception 'A quantidade da baixa precisa ser maior que zero.';
  end if;

  select *
  into v_loss
  from public.animal_lot_losses
  where id = p_loss_id
  for update;

  if not found then
    raise exception 'Baixa nao encontrada.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = v_loss.lot_id
  for update;

  if not found then
    raise exception 'Lote da baixa nao encontrado.';
  end if;

  if not (
    (
      v_lot.user_id = v_actor_user_id
      and v_lot.farm_id is null
    )
    or public.user_can_write_lot(v_lot.id, 'losses')
  ) then
    raise exception 'Sem permissao para alterar esta baixa.';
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
    and user_id = v_lot.user_id
  returning * into v_updated_lot;

  update public.animal_lot_losses
  set
    loss_type = p_loss_type,
    occurred_on = p_occurred_on,
    quantity = p_quantity,
    reason = p_reason
  where id = p_loss_id
    and user_id = v_lot.user_id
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
  v_actor_user_id uuid := (select auth.uid());
  v_loss public.animal_lot_losses%rowtype;
  v_lot public.animal_lots%rowtype;
  v_updated_lot public.animal_lots%rowtype;
begin
  if v_actor_user_id is null then
    raise exception 'Sessao invalida.';
  end if;

  select *
  into v_loss
  from public.animal_lot_losses
  where id = p_loss_id
  for update;

  if not found then
    raise exception 'Baixa nao encontrada.';
  end if;

  select *
  into v_lot
  from public.animal_lots
  where id = v_loss.lot_id
  for update;

  if not found then
    raise exception 'Lote da baixa nao encontrado.';
  end if;

  if not (
    (
      v_lot.user_id = v_actor_user_id
      and v_lot.farm_id is null
    )
    or public.user_can_write_lot(v_lot.id, 'losses')
  ) then
    raise exception 'Sem permissao para excluir esta baixa.';
  end if;

  if v_lot.quantity + v_loss.quantity > v_lot.initial_quantity then
    raise exception 'Excluir a baixa excede a quantidade inicial do lote.';
  end if;

  delete from public.animal_lot_losses
  where id = p_loss_id
    and user_id = v_lot.user_id;

  update public.animal_lots
  set quantity = quantity + v_loss.quantity
  where id = v_lot.id
    and user_id = v_lot.user_id
  returning * into v_updated_lot;

  return jsonb_build_object(
    'loss', to_jsonb(v_loss),
    'lot', to_jsonb(v_updated_lot)
  );
end;
$$;

grant execute on function public.accept_farm_invitation(text) to authenticated;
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
grant execute on function public.create_expense_with_allocations(
  public.expense_allocation_method,
  numeric,
  text,
  date,
  uuid[]
) to authenticated;
grant execute on function public.record_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) to authenticated;
grant execute on function public.record_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) to authenticated;
grant execute on function public.record_lot_sale(
  numeric,
  text,
  numeric,
  uuid,
  numeric,
  integer,
  date
) to authenticated;
grant execute on function public.undo_lot_sale(uuid) to authenticated;
grant execute on function public.update_animal_loss(
  uuid,
  public.animal_loss_type,
  date,
  text
) to authenticated;
grant execute on function public.delete_animal_loss(uuid) to authenticated;
grant execute on function public.update_animal_lot_loss(
  uuid,
  public.animal_loss_type,
  date,
  integer,
  text
) to authenticated;
grant execute on function public.delete_animal_lot_loss(uuid) to authenticated;
