-- After assigning the owner, in an isolated empty test database.
begin;
select set_config('request.jwt.claim.sub', (select user_id::text from private.app_owner), true);
do $$ begin
  if has_function_privilege('authenticated','public.delete_category(uuid)','execute')
    or has_function_privilege('anon','public.delete_category(uuid,integer)','execute')
    or has_function_privilege('anon','public.restore_empty_backup(jsonb)','execute')
    then raise exception 'Unexpected RPC grants'; end if;
end $$;
set local role authenticated;
do $$
declare original uuid := gen_random_uuid(); category uuid := gen_random_uuid(); next_task public.tasks;
  sample jsonb := jsonb_build_object('demo',false,'formatVersion',7,'categories','[]'::jsonb,'notes','[]'::jsonb,
    'tasks', jsonb_build_array(jsonb_build_object('id',original,'version',3,'title','Weekdays','pinned',true,
      'plannedDate','2026-12-21','dueDate','2026-12-23','deferredUntil','2026-12-22',
      'recurrence','{"frequency":"weekly","weekdays":[1,4],"plannedDay":21,"dueDay":23}'::jsonb)));
begin
  begin
    perform public.restore_empty_backup(sample || '{"notes":[{}]}'::jsonb);
    raise exception 'Accepted malformed backup';
  exception when not_null_violation then null; end;
  if exists(select from public.tasks) then raise exception 'Partial restore'; end if;
  perform public.restore_empty_backup(sample);
  begin
    perform public.restore_empty_backup(sample);
    raise exception 'Allowed overwrite';
  exception when no_data_found then null; end;
  insert into public.categories(id,owner_id,name) values (category,auth.uid(),'Category');
  update public.categories set name = 'New name' where id = category;
  begin
    perform public.delete_category(category,1);
    raise exception 'Stale delete';
  exception when serialization_failure then null; end;
  perform public.delete_category(category,2);
  if (select deferred_until from public.tasks where id = original) is distinct from date '2026-12-22' then raise exception 'Lost deferral'; end if;
  update public.tasks set snooze_at = now() + interval '15 minutes', remind_at = now() + interval '1 hour' where id = original;
  update public.tasks set skipped_at = now() where id = original;
  if not exists(select from public.tasks where id = original and skipped_at is not null and completed_at is null
    and repeat_weekdays is null and snooze_at is null and remind_at is null) then raise exception 'Invalid skip'; end if;
  select * into strict next_task from public.tasks where id <> original;
  if next_task.planned_date <> '2026-12-24' or next_task.due_date <> '2026-12-26' or next_task.deferred_until is not null
    or next_task.repeat_weekdays is distinct from array[1,4]::smallint[] then raise exception 'Invalid Thursday'; end if;
  update public.tasks set skipped_at = null where id = original;
  update public.tasks set completed_at = now() where id in (original, next_task.id);
  if (select count(*) from public.tasks) <> 3 or not exists(select from public.tasks where planned_date='2026-12-28')
    then raise exception 'Series fork or lost Monday'; end if;
end $$;
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-999999999999';
do $$ begin
  begin
    perform public.restore_empty_backup('{}'::jsonb);
    raise exception 'Allowed another owner';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
