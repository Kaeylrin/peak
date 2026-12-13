begin;

create function public.peak_server_time() returns timestamptz
language sql volatile set search_path = '' as $$
  select clock_timestamp();
$$;

revoke execute on function public.peak_server_time() from public, anon, authenticated;
grant execute on function public.peak_server_time() to authenticated;

commit;
