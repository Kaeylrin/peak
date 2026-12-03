begin;

create schema if not exists peak_private;
revoke all on schema peak_private from public;
grant usage on schema peak_private to authenticated;

create table public.peak_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 240),
  photo text check (char_length(photo) <= 180000 and photo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$'),
  focus_minutes integer check (focus_minutes >= 0),
  share_online boolean not null default false,
  last_seen timestamptz,
  check (share_online or last_seen is null)
);

create table public.peak_squads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  timer_ends_at timestamptz
);

create table public.peak_squad_members (
  squad_id uuid references public.peak_squads(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (squad_id, user_id)
);
create index peak_members_user on public.peak_squad_members(user_id, squad_id);

create table public.peak_squad_items (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.peak_squads(id) on delete cascade,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  title text not null check (char_length(trim(title)) between 1 and 160),
  stage text not null default 'queued' check (stage in ('queued','working','done')),
  scheduled_on date
);
create index peak_items_squad on public.peak_squad_items(squad_id, created_at);

create table peak_private.invites (
  token uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.peak_squads(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '1 day'
);

create function peak_private.member_of(squad uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.peak_squad_members m where m.squad_id = squad and m.user_id = (select auth.uid()));
$$;
create function peak_private.owns(squad uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.peak_squads s where s.id = squad and s.owner_id = (select auth.uid()));
$$;
create function peak_private.shares_squad(person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.peak_squad_members mine
    join public.peak_squad_members theirs using (squad_id)
    where mine.user_id = (select auth.uid()) and theirs.user_id = person
  );
$$;
revoke execute on all functions in schema peak_private from public, anon, authenticated;
grant execute on function peak_private.member_of(uuid), peak_private.owns(uuid), peak_private.shares_squad(uuid) to authenticated;

alter table public.peak_profiles enable row level security;
alter table public.peak_squads enable row level security;
alter table public.peak_squad_members enable row level security;
alter table public.peak_squad_items enable row level security;
alter table peak_private.invites enable row level security;

revoke all on public.peak_profiles, public.peak_squads, public.peak_squad_members, public.peak_squad_items from public, anon, authenticated;
grant select on public.peak_profiles, public.peak_squads, public.peak_squad_members, public.peak_squad_items to authenticated;
grant insert (user_id, display_name, bio, photo, focus_minutes, share_online, last_seen),
  update (user_id, display_name, bio, photo, focus_minutes, share_online, last_seen) on public.peak_profiles to authenticated;
grant insert (squad_id,title,stage,scheduled_on), update (title,stage,scheduled_on),
  delete on public.peak_squad_items to authenticated;

create policy see_teammates on public.peak_profiles for select to authenticated
  using (user_id = (select auth.uid()) or peak_private.shares_squad(user_id));
create policy insert_own_profile on public.peak_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy edit_own_profile on public.peak_profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy read_own_squads on public.peak_squads for select to authenticated using (peak_private.member_of(id));
create policy read_teammates on public.peak_squad_members for select to authenticated using (peak_private.member_of(squad_id));
create policy read_shared_items on public.peak_squad_items for select to authenticated using (peak_private.member_of(squad_id));
create policy add_shared_items on public.peak_squad_items for insert to authenticated
  with check (peak_private.member_of(squad_id) and created_by = (select auth.uid()));
create policy edit_shared_items on public.peak_squad_items for update to authenticated
  using (peak_private.member_of(squad_id)) with check (peak_private.member_of(squad_id));
create policy remove_shared_items on public.peak_squad_items for delete to authenticated
  using (peak_private.member_of(squad_id) and (created_by = (select auth.uid()) or peak_private.owns(squad_id)));

create function public.peak_create_squad(squad_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  result uuid;
begin
  if me is null then raise exception 'Sign in to create a squad.'; end if;
  insert into public.peak_squads(name,owner_id) values(trim(squad_name),me) returning id into result;
  insert into public.peak_squad_members(squad_id,user_id) values(result,me);
  return result;
end;
$$;

create function public.peak_invite(squad uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  perform 1 from public.peak_squads where id = squad for update;
  if not peak_private.owns(squad) then raise exception 'Only the owner can invite members.'; end if;
  delete from peak_private.invites where squad_id = squad and expires_at <= now();
  insert into peak_private.invites(squad_id) values(squad) returning token into result;
  return result;
end;
$$;

create function public.peak_join(invite uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  result uuid;
begin
  if me is null then raise exception 'Sign in to join a squad.'; end if;
  select squad_id into result from peak_private.invites where token = invite and expires_at > now();
  if result is null then raise exception 'This invite is invalid, expired, or already used.'; end if;
  perform 1 from public.peak_squads where id = result for update;
  delete from peak_private.invites where token = invite and expires_at > now();
  if not found then raise exception 'This invite is invalid, expired, or already used.'; end if;
  insert into public.peak_squad_members(squad_id,user_id) values(result,me) on conflict do nothing;
  return result;
end;
$$;

create function public.peak_leave(squad uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
  successor uuid;
  me uuid := auth.uid();
begin
  select owner_id into owner from public.peak_squads where id = squad for update;
  if not peak_private.member_of(squad) then raise exception 'You are not a member of this squad.'; end if;
  if owner = me then
    select user_id into successor from public.peak_squad_members
      where squad_id = squad and user_id <> me order by joined_at, user_id limit 1;
    if successor is null then
      delete from public.peak_squads where id = squad;
      return;
    end if;
    update public.peak_squads set owner_id = successor where id = squad;
    delete from peak_private.invites where squad_id = squad;
  end if;
  delete from public.peak_squad_members where squad_id = squad and user_id = me;
end;
$$;

create function public.peak_group_timer(squad uuid, minutes integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not peak_private.owns(squad) then raise exception 'Only the owner can set the group timer.'; end if;
  if minutes is null or minutes not between 0 and 120 then raise exception 'Choose a duration from 0 to 120 minutes.'; end if;
  update public.peak_squads set timer_ends_at = case when minutes = 0 then null else now() + make_interval(mins => minutes) end
    where id = squad and owner_id = auth.uid();
end;
$$;

revoke execute on function public.peak_create_squad(text), public.peak_invite(uuid), public.peak_join(uuid),
  public.peak_leave(uuid), public.peak_group_timer(uuid,integer) from public, anon, authenticated;
grant execute on function public.peak_create_squad(text), public.peak_invite(uuid), public.peak_join(uuid),
  public.peak_leave(uuid), public.peak_group_timer(uuid,integer) to authenticated;

commit;
