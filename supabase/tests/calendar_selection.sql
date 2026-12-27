begin;
select set_config('request.jwt.claim.sub',(select user_id::text from private.app_owner),true);
do $$ begin
  if has_function_privilege('authenticated','public.save_calendar_selection(uuid,uuid,jsonb,jsonb)','execute')
    or has_function_privilege('anon','public.save_calendar_selection(uuid,uuid,jsonb,jsonb)','execute')
    then raise exception 'Unexpected selection grants'; end if;
end $$;
insert into public.calendar_connections(owner_id,enabled,sealed_token,account_id,email)
  values(auth.uid(),true,'test','test','test@example.invalid');
set local role authenticated;
insert into public.tasks(id,owner_id,title,planned_date,due_date) values
  ('20000000-0000-4000-8000-000000000001',auth.uid(),'One','2027-01-03','2027-01-05'),
  ('20000000-0000-4000-8000-000000000002',auth.uid(),'Two','2027-01-04','2027-01-05');
reset role;
set local role service_role;
do $$
declare
  owner uuid := current_setting('request.jwt.claim.sub')::uuid;
  worker uuid := gen_random_uuid();
  prefs jsonb := '{"plans":true,"deadlines":true,"writeback":true,"dot":false,"categories":null,"externalIds":[]}';
  choice jsonb := '[{"id":"20000000-0000-4000-8000-000000000001","version":1,"selected":true,"dueSelected":false}]';
begin
  if (select selection_ready from public.calendar_connections) or public.calendar_tasks(owner) @> '[{"selected":true}]'
    then raise exception 'Unexpected opt-in'; end if;
  begin
    perform public.save_calendar_selection(owner,null,prefs,choice ||
      '[{"id":"20000000-0000-4000-8000-000000000002","version":2,"selected":true,"dueSelected":true}]'::jsonb);
    raise exception 'Stale selection accepted';
  exception when raise_exception then
    if sqlerrm <> 'Selection conflict' then raise; end if;
  end;
  if (select selection_ready from public.calendar_connections) or public.calendar_tasks(owner) @> '[{"selected":true}]'
    then raise exception 'Partial save'; end if;
  perform public.save_calendar_selection(owner,null,prefs,choice ||
    '[{"id":"20000000-0000-4000-8000-000000000002","version":1,"selected":false,"dueSelected":true}]'::jsonb);
  if not (select selection_ready from public.calendar_connections) or
    not public.calendar_tasks(owner) @> '[{"title":"One","selected":true,"dueSelected":false},{"title":"Two","selected":false,"dueSelected":true}]'
    then raise exception 'Selection missing'; end if;
  update public.calendar_connections set lease=worker,lease_until=now()+interval '1 minute';
  if public.calendar_change(owner,worker,'{"id":"20000000-0000-4000-8000-000000000002","version":2,"planned":"2027-01-05"}') is not null
    then raise exception 'Hidden plan updated'; end if;
  if public.calendar_change(owner,worker,'{"id":"20000000-0000-4000-8000-000000000001","version":2,"due":"2027-01-06"}') is not null
    then raise exception 'Hidden deadline updated'; end if;
  if public.calendar_change(owner,worker,'{"id":"20000000-0000-4000-8000-000000000002","version":2,"due":"2027-01-06"}') is null
    then raise exception 'Visible deadline rejected'; end if;
  if public.calendar_change(owner,worker,'{"id":"20000000-0000-4000-8000-000000000001","version":2,"planned":"2027-01-02"}') is null
    then raise exception 'Visible plan rejected'; end if;
  begin
    perform public.save_calendar_selection(owner,null,prefs,'[]');
    raise exception 'Lease ignored';
  exception when raise_exception then
    if sqlerrm <> 'Calendar unavailable' then raise; end if;
  end;
end $$;
rollback;
