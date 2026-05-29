-- Fixed-window rate limiting backed by Postgres so limits are shared across
-- all serverless instances. State lives in a per-user/per-bucket row that the
-- consume_rate_limit RPC updates atomically.

create table if not exists public.rate_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null,
  window_start timestamptz not null default now(),
  count integer not null default 0,
  primary key (user_id, bucket)
);

-- RLS on with no policies: direct access is denied for authenticated/anon.
-- Only the SECURITY DEFINER RPC below (running as the function owner) may
-- read/write this table.
alter table public.rate_limits enable row level security;

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_max_requests integer,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_now timestamptz := now();
  v_window timestamptz;
  v_count integer;
  v_retry_after integer;
begin
  if v_user_id is null then
    raise exception 'Sessao invalida.' using errcode = 'P0001';
  end if;

  if p_max_requests is null or p_max_requests < 1
     or p_window_seconds is null or p_window_seconds < 1 then
    raise exception 'Parametros de rate limit invalidos.' using errcode = 'P0001';
  end if;

  insert into public.rate_limits as rl (user_id, bucket, window_start, count)
  values (v_user_id, p_bucket, v_now, 1)
  on conflict (user_id, bucket) do update
    set
      window_start = case
        when rl.window_start < v_now - make_interval(secs => p_window_seconds)
          then v_now
        else rl.window_start
      end,
      count = case
        when rl.window_start < v_now - make_interval(secs => p_window_seconds)
          then 1
        else rl.count + 1
      end
  returning rl.window_start, rl.count into v_window, v_count;

  if v_count > p_max_requests then
    v_retry_after := greatest(
      1,
      ceil(
        extract(
          epoch from (v_window + make_interval(secs => p_window_seconds) - v_now)
        )
      )::integer
    );

    return jsonb_build_object(
      'allowed', false,
      'limit', p_max_requests,
      'remaining', 0,
      'retry_after', v_retry_after
    );
  end if;

  return jsonb_build_object(
    'allowed', true,
    'limit', p_max_requests,
    'remaining', p_max_requests - v_count,
    'retry_after', 0
  );
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
revoke all on function public.consume_rate_limit(text, integer, integer) from anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;
