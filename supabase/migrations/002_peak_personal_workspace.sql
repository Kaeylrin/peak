begin;

create table public.peak_personal_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object' and snapshot @> '{"v":2}'::jsonb),
  revision integer not null check (revision > 0)
);

alter table public.peak_personal_workspaces enable row level security;
revoke all on public.peak_personal_workspaces from public, anon, authenticated;
grant select on public.peak_personal_workspaces to authenticated;
create policy "Read own personal workspace" on public.peak_personal_workspaces
  for select to authenticated using ((select auth.uid()) = user_id);

create function public.peak_save_personal_workspace(expected_revision integer, next_snapshot jsonb)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  saved_revision integer;
begin
  if owner_id is null then
    raise exception 'Sign in to save your workspace' using errcode = '42501';
  end if;

  if expected_revision = 0 then
    insert into public.peak_personal_workspaces as workspace (user_id, snapshot, revision)
    values (owner_id, next_snapshot, 1)
    on conflict (user_id) do nothing
    returning workspace.revision into saved_revision;
  else
    update public.peak_personal_workspaces as workspace
    set snapshot = next_snapshot, revision = workspace.revision + 1
    where workspace.user_id = owner_id and workspace.revision = expected_revision
    returning workspace.revision into saved_revision;
  end if;
  return saved_revision;
end;
$$;

revoke all on function public.peak_save_personal_workspace(integer, jsonb) from public, anon;
grant execute on function public.peak_save_personal_workspace(integer, jsonb) to authenticated;

commit;
