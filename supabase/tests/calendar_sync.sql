-- Isolated database with one owner, run as postgres.
begin;
select set_config('request.jwt.claim.sub',(select user_id::text from private.app_owner),true);
do $$ begin
  if has_table_privilege('authenticated','public.calendar_connections','select,update,insert,delete')
    or has_table_privilege('anon','public.calendar_connections','select,update,insert,delete')
    or has_function_privilege('authenticated','public.calendar_tasks(uuid)','execute')
    or has_function_privilege('anon','public.calendar_tasks(uuid)','execute')
    or has_function_privilege('authenticated','private.queue_calendar_sync()','execute')
    then raise exception 'Unexpected calendar grants'; end if;
end $$;

insert into public.calendar_connections(owner_id,enabled,sealed_token,account_id,email)
  values(auth.uid(),true,'synthetic','test','test@example.invalid');
set local role authenticated;
insert into public.tasks(owner_id,title,planned_date,deferred_until,due_date)
  values(auth.uid(),'Deferred','2027-01-02','2027-01-04','2027-01-05'),
        (auth.uid(),'No dates',null,null,null);
reset role;
set local role service_role;
do $$
declare owner uuid := current_setting('request.jwt.claim.sub')::uuid; tasks jsonb;
begin
  tasks := public.calendar_tasks(owner);
  if jsonb_array_length(tasks) <> 1 or tasks->0->>'planned' <> '2027-01-04'
    or tasks->0->>'due' <> '2027-01-05' or (select revision from public.calendar_connections) <> 3
    or public.calendar_tasks(gen_random_uuid()) <> '[]' then raise exception 'Snapshot mismatch'; end if;
  update public.calendar_connections set categories = array['unknown'];
  if public.calendar_tasks(owner) <> '[]' then raise exception 'Filter ignored'; end if;
  update public.calendar_connections set categories = array['none'];
end $$;
reset role;
set local role authenticated;
update public.tasks set completed_at = now() where title = 'Deferred';
reset role;
do $$ begin
  if public.calendar_tasks(auth.uid()) <> '[]' then raise exception 'Archive included'; end if;
end $$;
update public.tasks set completed_at = null where title = 'Deferred';
delete from public.tasks where title = 'Deferred';
do $$ begin
  if (select revision from public.calendar_connections) <> 6 or public.calendar_tasks(auth.uid()) <> '[]'
    then raise exception 'Missing changes'; end if;
end $$;
rollback;
