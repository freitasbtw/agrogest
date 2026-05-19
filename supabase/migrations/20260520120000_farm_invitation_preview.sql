-- Stores collaborator display names and exposes invitation previews.

alter table public.farm_members
  add column if not exists display_name text;

alter table public.farm_invitations
  add column if not exists invited_by_name text,
  add column if not exists invited_by_email text;

-- Backfill display_name for existing members from auth.users metadata.
update public.farm_members fm
set display_name = coalesce(
  nullif(trim(au.raw_user_meta_data ->> 'full_name'), ''),
  nullif(trim(au.raw_user_meta_data ->> 'name'), ''),
  null
)
from auth.users au
where au.id = fm.user_id
  and fm.display_name is null;

-- Backfill invited_by_name and invited_by_email for existing invitations.
update public.farm_invitations fi
set
  invited_by_name = coalesce(
    fi.invited_by_name,
    nullif(trim(au.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(au.raw_user_meta_data ->> 'name'), ''),
    null
  ),
  invited_by_email = coalesce(
    fi.invited_by_email,
    nullif(lower(au.email), '')
  )
from auth.users au
where au.id = fi.invited_by
  and (fi.invited_by_name is null or fi.invited_by_email is null);

-- Owner trigger now also captures display_name.
create or replace function public.ensure_farm_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_display_name text;
begin
  select
    lower(email),
    coalesce(
      nullif(trim(raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(raw_user_meta_data ->> 'name'), ''),
      null
    )
  into v_email, v_display_name
  from auth.users
  where id = new.user_id;

  insert into public.farm_members (
    farm_id,
    owner_user_id,
    user_id,
    email,
    display_name,
    role,
    read_permissions,
    write_permissions
  )
  values (
    new.id,
    new.user_id,
    new.user_id,
    v_email,
    v_display_name,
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
    display_name = coalesce(excluded.display_name, public.farm_members.display_name),
    role = 'owner',
    read_permissions = excluded.read_permissions,
    write_permissions = excluded.write_permissions,
    updated_at = now();

  return new;
end;
$$;

-- Accept RPC now also captures display_name when adding a member.
create or replace function public.accept_farm_invitation(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text := public.current_auth_email();
  v_display_name text;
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

  select coalesce(
    nullif(trim(raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(raw_user_meta_data ->> 'name'), ''),
    null
  )
  into v_display_name
  from auth.users
  where id = v_user_id;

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
    display_name,
    role,
    read_permissions,
    write_permissions
  )
  values (
    v_invitation.farm_id,
    v_invitation.owner_user_id,
    v_user_id,
    v_email,
    v_display_name,
    'member',
    v_invitation.read_permissions,
    v_invitation.write_permissions
  )
  on conflict (farm_id, user_id) do update
  set
    email = excluded.email,
    display_name = coalesce(excluded.display_name, public.farm_members.display_name),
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

-- Preview RPC: returns farm/inviter info for the convites/[token] page.
-- SECURITY DEFINER so the unauthenticated/wrong-account viewer can see the card
-- without bypassing the email match (which is enforced on accept).
create or replace function public.get_farm_invitation_preview(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.farm_invitations%rowtype;
  v_farm public.farms%rowtype;
  v_inviter_name text;
  v_inviter_email text;
begin
  select *
  into v_invitation
  from public.farm_invitations
  where token_hash = p_token_hash;

  if not found then
    return null;
  end if;

  select *
  into v_farm
  from public.farms
  where id = v_invitation.farm_id;

  if not found then
    return jsonb_build_object(
      'invitation', jsonb_build_object(
        'id', v_invitation.id,
        'invited_email', v_invitation.invited_email,
        'status', v_invitation.status,
        'expires_at', v_invitation.expires_at,
        'created_at', v_invitation.created_at,
        'revoked_at', v_invitation.revoked_at,
        'read_permissions', v_invitation.read_permissions,
        'write_permissions', v_invitation.write_permissions
      ),
      'farm', null,
      'inviter', null
    );
  end if;

  select
    coalesce(
      nullif(trim(raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(raw_user_meta_data ->> 'name'), ''),
      nullif(v_invitation.invited_by_name, ''),
      null
    ),
    coalesce(
      nullif(lower(email), ''),
      nullif(lower(v_invitation.invited_by_email), '')
    )
  into v_inviter_name, v_inviter_email
  from auth.users
  where id = v_invitation.invited_by;

  return jsonb_build_object(
    'invitation', jsonb_build_object(
      'id', v_invitation.id,
      'invited_email', v_invitation.invited_email,
      'status', v_invitation.status,
      'expires_at', v_invitation.expires_at,
      'created_at', v_invitation.created_at,
      'revoked_at', v_invitation.revoked_at,
      'read_permissions', v_invitation.read_permissions,
      'write_permissions', v_invitation.write_permissions
    ),
    'farm', jsonb_build_object(
      'id', v_farm.id,
      'name', v_farm.name,
      'location', v_farm.location,
      'culture_type', v_farm.culture_type,
      'area_hectares', v_farm.area_hectares,
      'created_at', v_farm.created_at
    ),
    'inviter', jsonb_build_object(
      'name', coalesce(v_inviter_name, v_invitation.invited_by_name),
      'email', coalesce(v_inviter_email, v_invitation.invited_by_email)
    )
  );
end;
$$;

grant execute on function public.get_farm_invitation_preview(text) to authenticated;
grant execute on function public.get_farm_invitation_preview(text) to anon;
