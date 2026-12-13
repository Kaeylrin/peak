begin;

alter table peak_private.invites add column code text unique
  check (code is null or code ~ '^PEAK-[A-Z0-9]{6}$');

create table peak_private.invite_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0
);
alter table peak_private.invite_attempts enable row level security;
revoke all on peak_private.invite_attempts from public, anon, authenticated;

create function public.peak_invite_code(squad uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  new_token uuid;
  candidate text;
  random_bytes bytea;
  alphabet constant text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  attempt integer;
begin
  new_token := public.peak_invite(squad);
  for attempt in 1..20 loop
    random_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    candidate := 'PEAK-';
    for i in 0..5 loop
      candidate := candidate || substr(alphabet, (get_byte(random_bytes, i) % 36) + 1, 1);
    end loop;
    begin
      update peak_private.invites as i set code = candidate where i.token = new_token;
      return jsonb_build_object('token', new_token, 'code', candidate);
    exception when unique_violation then
      null;
    end;
  end loop;
  raise exception 'Could not create an invite. Please try again.';
end;
$$;

create function public.peak_join_code(invite_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  count_attempts integer;
  token uuid;
  squad_id uuid;
begin
  if me is null then raise exception 'Sign in to join a squad.'; end if;
  insert into peak_private.invite_attempts as attempts (user_id, window_started_at, attempts)
    values (me, now(), 1)
    on conflict (user_id) do update set
      window_started_at = case when attempts.window_started_at <= now() - interval '10 minutes' then now() else attempts.window_started_at end,
      attempts = case when attempts.window_started_at <= now() - interval '10 minutes' then 1 else attempts.attempts + 1 end
    returning attempts.attempts into count_attempts;
  if count_attempts > 10 then
    return jsonb_build_object('error', 'Too many attempts. Wait 10 minutes and try again.');
  end if;
  select i.token into token from peak_private.invites i
    where i.code = upper(trim(invite_code)) and i.expires_at > now();
  if token is null then
    return jsonb_build_object('error', 'This invite is invalid, expired, or already used.');
  end if;
  begin
    squad_id := public.peak_join(token);
  exception when others then
    return jsonb_build_object('error', 'This invite is invalid, expired, or already used.');
  end;
  return jsonb_build_object('squad_id', squad_id);
end;
$$;

revoke execute on function public.peak_invite_code(uuid), public.peak_join_code(text) from public, anon, authenticated;
grant execute on function public.peak_invite_code(uuid), public.peak_join_code(text) to authenticated;

commit;
