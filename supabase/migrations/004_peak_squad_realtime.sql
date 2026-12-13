begin;

-- Private broadcasts carry no task or profile data. Clients fetch changes through RLS.
create policy "Peak squad members receive updates" on realtime.messages
  for select to authenticated
  using (
    extension = 'broadcast' and
    case when (select realtime.topic()) ~* '^squad:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then peak_private.member_of(substr((select realtime.topic()), 7)::uuid)
      else false end
  );

create function peak_private.notify_squad_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare squad_id uuid;
begin
  if tg_table_name = 'peak_squads' then
    if tg_op = 'DELETE' then squad_id := old.id; else squad_id := new.id; end if;
  else
    if tg_op = 'DELETE' then squad_id := old.squad_id; else squad_id := new.squad_id; end if;
  end if;
  begin
    perform realtime.send(jsonb_build_object('changed', true), 'change', 'squad:' || squad_id::text, true);
  exception when others then
    raise warning 'Could not broadcast a Squad update; polling will retry.';
  end;
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

create function peak_private.notify_squad_profile_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare squad_id uuid;
begin
  -- Presence heartbeats should not trigger a refresh loop.
  if tg_op = 'UPDATE' and
    row(new.display_name,new.bio,new.photo,new.focus_minutes,new.share_online) is not distinct from
    row(old.display_name,old.bio,old.photo,old.focus_minutes,old.share_online) then
    return new;
  end if;
  for squad_id in select m.squad_id from public.peak_squad_members m where m.user_id = new.user_id loop
    begin
      perform realtime.send(jsonb_build_object('changed', true), 'change', 'squad:' || squad_id::text, true);
    exception when others then
      raise warning 'Could not broadcast a Squad profile update; polling will retry.';
    end;
  end loop;
  return new;
end;
$$;

revoke execute on function peak_private.notify_squad_change(), peak_private.notify_squad_profile_change() from public, anon, authenticated;

create trigger peak_squad_items_realtime after insert or update or delete on public.peak_squad_items
  for each row execute function peak_private.notify_squad_change();
create trigger peak_squad_members_realtime after insert or update or delete on public.peak_squad_members
  for each row execute function peak_private.notify_squad_change();
create trigger peak_squads_realtime after update or delete on public.peak_squads
  for each row execute function peak_private.notify_squad_change();
create trigger peak_profiles_realtime after insert or update on public.peak_profiles
  for each row execute function peak_private.notify_squad_profile_change();

commit;
