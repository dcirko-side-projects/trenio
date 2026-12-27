begin;
select set_config('request.jwt.claim.sub',(select user_id::text from private.app_owner),true);
do $$ begin
  if has_table_privilege('authenticated','public.calendar_receipts','select,update,insert,delete')
    or has_table_privilege('anon','public.calendar_receipts','select,update,insert,delete')
    or has_function_privilege('authenticated','public.calendar_change(uuid,uuid,jsonb)','execute')
    or has_function_privilege('anon','public.calendar_change(uuid,uuid,jsonb)','execute')
    then raise exception 'Unexpected scheduling grants'; end if;
end $$;

insert into public.calendar_connections(owner_id,enabled,sealed_token,account_id,email,lease,lease_until,writeback,dot,plan_calendar,selection_ready)
values(auth.uid(),true,'test','test','test@example.invalid','30000000-0000-4000-8000-000000000001',now()+interval '1 minute',true,true,'calendar',true);
set local role authenticated;
select public.restore_empty_backup('{"formatVersion":9,"demo":false,"categories":[],"notes":[],"tasks":[
  {"id":"20000000-0000-4000-8000-000000000001","title":"Test","calendarSelected":true,"plannedDate":"2027-01-02","dueDate":"2027-01-04",
   "startTime":"09:00","durationMinutes":45,"recurrence":{"frequency":"daily","plannedDay":2,"dueDay":4},"version":2,"pinned":false}
]}');
reset role;
set local role service_role;
do $$
declare
  owner uuid := current_setting('request.jwt.claim.sub')::uuid;
  worker uuid := '30000000-0000-4000-8000-000000000001';
  cmd jsonb := '{"event":"g1","etag":"initial","title":"Dot","planned":"2027-02-01","startTime":"08:00","durationMinutes":30}';
  edit jsonb := '{"id":"20000000-0000-4000-8000-000000000001","version":2,"planned":"2027-01-03","due":"2027-01-05","startTime":"14:00","durationMinutes":60}';
  imported uuid;
begin
  if (public.calendar_tasks(owner)->0->>'startTime') is distinct from '09:00' then raise exception 'Recovery'; end if;
  if public.calendar_change(owner,worker,edit) is null then raise exception 'Edit failed'; end if;
  if public.calendar_change(owner,worker,edit) is not null then raise exception 'Stale write'; end if;
  if public.calendar_change(owner,worker,edit || '{"version":3,"planned":"2027-01-09"}') is not null then raise exception 'Invalid range'; end if;
  if public.calendar_change(owner,worker,edit || '{"version":3,"planned":"2027-01-09","defer":true}') is null then raise exception 'Deferral rejected'; end if;
  if (public.calendar_tasks(owner)->0->>'planned') is distinct from '2027-01-09' then raise exception 'Deferral'; end if;
  imported := public.calendar_change(owner,worker,cmd);
  if imported is null or imported <> public.calendar_change(owner,worker,cmd)
    or jsonb_array_length(public.calendar_tasks(owner)) <> 2 then raise exception 'Import receipt'; end if;
  begin
    perform public.calendar_change(owner,gen_random_uuid(),cmd);
    raise exception 'Lease ignored';
  exception when raise_exception then
    if sqlerrm <> 'Invalid synchronization lease' then raise; end if;
  end;
end $$;
reset role;
set local role authenticated;
do $$ begin
  begin
    update public.tasks set start_time='25:00';
    raise exception 'Bad time allowed';
  exception when check_violation then null; end;
  update public.tasks set completed_at=now() where title='Test';
  if not exists(select from public.tasks where title='Test' and planned_date='2027-01-04'
    and calendar_selected and due_date='2027-01-06' and start_time='14:00' and duration_minutes=60 and completed_at is null)
    then raise exception 'Repeat lost timing'; end if;
end $$;
rollback;
