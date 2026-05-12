create table if not exists public.user_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_seen_at timestamptz not null default now(),
  skipped_at timestamptz,
  completed_at timestamptz,
  completed_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists user_onboarding_completed_at_idx
on public.user_onboarding (completed_at);

drop trigger if exists user_onboarding_set_updated_at on public.user_onboarding;

create trigger user_onboarding_set_updated_at
before update on public.user_onboarding
for each row execute function public.set_updated_at();

alter table public.user_onboarding enable row level security;

drop policy if exists "Users can read their onboarding status" on public.user_onboarding;
create policy "Users can read their onboarding status"
on public.user_onboarding for select
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their onboarding status" on public.user_onboarding;
create policy "Users can create their onboarding status"
on public.user_onboarding for insert
with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their onboarding status" on public.user_onboarding;
create policy "Users can update their onboarding status"
on public.user_onboarding for update
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
