begin;

create or replace function public.peak_join(invite uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  result uuid;
begin
  if me is null then raise exception 'Sign in to join a squad.'; end if;
  select squad_id into result from peak_private.invites where token = invite and expires_at > now();
  if result is null then raise exception 'This invite is invalid, expired, or already used.'; end if;

  -- Lock in the same order as invite issuance and leaving a squad.
  perform 1 from public.peak_squads where id = result for update;
  perform 1 from peak_private.invites where token = invite and expires_at > clock_timestamp() for update;
  if not found then raise exception 'This invite is invalid, expired, or already used.'; end if;

  -- Existing members can open the squad without spending the recipient's invite.
  if exists (select 1 from public.peak_squad_members where squad_id = result and user_id = me) then
    return result;
  end if;

  delete from peak_private.invites where token = invite;
  insert into public.peak_squad_members(squad_id,user_id) values(result,me);
  return result;
end;
$$;

commit;
