create table if not exists public.activity_logs (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null references auth.users(id) on delete cascade,
  action        text        not null,
  resource_type text        not null,
  resource_id   uuid,
  resource_name text,
  details       jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists activity_logs_user_id_created_at_idx
  on public.activity_logs (user_id, created_at desc);

alter table public.activity_logs enable row level security;

drop policy if exists "Users can view their own logs"
  on public.activity_logs;
create policy "Users can view their own logs"
  on public.activity_logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own logs"
  on public.activity_logs;
create policy "Users can insert their own logs"
  on public.activity_logs for insert
  with check (auth.uid() = user_id);
