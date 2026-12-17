-- Isolated database with one configured owner. Synthetic changes only.
begin;
set local timezone = 'Pacific/Auckland';
do $$ begin
  if has_function_privilege('anon', 'private.repeat_task()', 'execute')
    or has_function_privilege('authenticated', 'private.repeat_task()', 'execute')
    then raise exception 'Trigger exposed'; end if;
end $$;
select set_config('request.jwt.claim.sub', (select user_id::text from private.app_owner), true);
set local role authenticated;
do $$
declare
  original uuid := gen_random_uuid();
  category uuid := gen_random_uuid();
  source uuid := gen_random_uuid();
  successor public.tasks;
begin
  insert into public.categories(id, owner_id, name) values (category, auth.uid(), category::text);
  insert into public.tasks(id, owner_id, category_id, title, pinned, planned_date, due_date, repeat_frequency, repeat_planned_day, repeat_due_day, remind_at)
    values (original, auth.uid(), category, 'Recurring', true, '2099-01-01', '2099-01-10', 'monthly', 1, 10, '2099-01-03 10:00Z');
  update public.tasks set completed_at = now() where id = original and version = 1;
  update public.tasks set completed_at = now() where id = original and version = 1;
  select * into strict successor from public.tasks where category_id = category and id <> original;
  if successor.planned_date <> '2099-02-01' or successor.due_date <> '2099-02-10'
    or not successor.pinned or successor.title <> 'Recurring' or successor.version <> 1
    or successor.completed_at is not null or successor.remind_at is not null
    or successor.repeat_planned_day is distinct from 1 or successor.repeat_due_day is distinct from 10
    then raise exception 'Wrong successor'; end if;
  if not exists(select 1 from public.tasks where id = original and completed_at is not null and version = 2
    and remind_at is null and repeat_planned_day is null and repeat_due_day is null)
    then raise exception 'Original not archived'; end if;
  update public.tasks set completed_at = null where id = original;
  update public.tasks set completed_at = now() where id = original;
  update public.tasks set repeat_frequency = null, repeat_planned_day = null, repeat_due_day = null where id = successor.id;
  update public.tasks set completed_at = now() where id = successor.id;
  if (select count(*) from public.tasks where category_id = category) <> 2 then raise exception 'Duplicate'; end if;

  insert into public.tasks(owner_id, category_id, title, due_date, repeat_frequency, repeat_due_day)
    values (auth.uid(), category, 'Short', '2099-01-31', 'monthly', 31) returning id into original;
  insert into public.notes(id, owner_id, title, body) values (source, auth.uid(), 'Source',
    jsonb_set('{"type":"doc","content":[{"type":"taskList","content":[{"type":"taskItem","attrs":{"checked":false}}]}]}'::jsonb,
      '{content,0,content,0,attrs,taskId}', to_jsonb(original)));
  update public.notes set body = jsonb_set(body, '{content,0,content,0,attrs,checked}', 'true') where id = source;
  select * into strict successor from public.tasks where category_id = category and completed_at is null;
  if successor.due_date is distinct from date '2099-02-28' or successor.planned_date is not null
    or successor.repeat_due_day is distinct from 31 then raise exception 'February or checkbox'; end if;
  update public.tasks set completed_at = now() where id = successor.id;
  if not exists(select 1 from public.tasks where category_id = category and due_date = '2099-03-31')
    then raise exception 'End of month drift'; end if;
  update public.notes set body = jsonb_set(body, '{content,0,content,0,attrs,checked}', 'false') where id = source;
  if not exists(select 1 from public.tasks where id = original and completed_at is null and repeat_due_day is null)
    then raise exception 'Reopened wrong occurrence'; end if;

  insert into public.tasks(owner_id, category_id, title, planned_date, repeat_frequency, repeat_planned_day)
    values (auth.uid(), category, 'Late', '2000-01-01', 'monthly', 1),
           (auth.uid(), category, 'Daily', '2026-03-29', 'daily', 29),
           (auth.uid(), category, 'Weekly', '2026-12-29', 'weekly', 29),
           (auth.uid(), category, 'Yearly', '2028-02-29', 'yearly', 29);
  update public.tasks set completed_at = now() where category_id = category and due_date is null;
  if (select count(*) from public.tasks where category_id = category and completed_at is null and due_date is null and (
    (title = 'Late' and planned_date = '2000-02-01') or
    (title = 'Daily' and planned_date = '2026-03-30' and repeat_planned_day = 30) or
    (title = 'Weekly' and planned_date = '2027-01-05' and repeat_planned_day = 5) or
    (title = 'Yearly' and planned_date = '2029-02-28' and repeat_planned_day = 29)
  )) <> 4 then raise exception 'Wrong interval or missed range skipped'; end if;
  begin
    insert into public.tasks(owner_id, title, planned_date, due_date, repeat_frequency, repeat_planned_day, repeat_due_day)
      values (auth.uid(), 'Invalid', '2099-01-31', '2099-01-01', 'monthly', 31, 1);
    raise exception 'Reversed dates allowed';
  exception when check_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
do $$ begin
  update public.tasks set completed_at = now() where repeat_due_day is not null;
  if found then raise exception 'Other account could complete a task'; end if;
end $$;
rollback;
