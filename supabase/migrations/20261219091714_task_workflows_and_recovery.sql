begin;
alter table public.tasks
  add column deferred_until date,
  add column skipped_at timestamptz,
  add column snooze_at timestamptz,
  add column repeat_weekdays smallint[],
  add constraint skipped_not_completed check (skipped_at is null or (completed_at is null and repeat_frequency is null)),
  add constraint valid_weekdays check (repeat_weekdays is null or (
    repeat_frequency is not distinct from 'weekly' and cardinality(repeat_weekdays) between 1 and 7
    and array_ndims(repeat_weekdays) = 1 and repeat_weekdays <@ array[1,2,3,4,5,6,7]::smallint[]
    and array_position(repeat_weekdays,null) is null
  ));

create or replace function private.repeat_task() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  next_planned date;
  next_due date;
  planned_day integer := old.repeat_planned_day;
  due_day integer := old.repeat_due_day;
  step_days integer;
  step_months interval;
begin
  -- Always advance one interval from the scheduled dates, even if overdue.
  if old.repeat_frequency in ('daily', 'weekly') then
    step_days := case when old.repeat_frequency = 'daily' then 1 else 7 end;
    if old.repeat_weekdays is not null then
      select min(n) into step_days from generate_series(1,7) n
        where extract(isodow from coalesce(old.planned_date, old.due_date) + n) = any(old.repeat_weekdays);
    end if;
    next_planned := old.planned_date + step_days;
    next_due := old.due_date + step_days;
    planned_day := extract(day from next_planned);
    due_day := extract(day from next_due);
  else
    step_months := case when old.repeat_frequency = 'monthly' then interval '1 month' else interval '1 year' end;
    next_planned := (date_trunc('month', old.planned_date::timestamp) + step_months)::date;
    next_due := (date_trunc('month', old.due_date::timestamp) + step_months)::date;
    next_planned := least(next_planned + planned_day - 1, (next_planned + interval '1 month')::date - 1);
    next_due := least(next_due + due_day - 1, (next_due + interval '1 month')::date - 1);
  end if;

  insert into public.tasks(owner_id, category_id, title, pinned, planned_date, due_date,
    repeat_frequency, repeat_planned_day, repeat_due_day, repeat_weekdays)
  values (old.owner_id, new.category_id, new.title, new.pinned, next_planned, next_due,
    old.repeat_frequency, planned_day, due_day, old.repeat_weekdays);

  -- Restoring this occurrence (also via a linked checkbox) must not fork the series.
  new.repeat_weekdays := null;
  new.repeat_frequency := null;
  new.repeat_planned_day := null;
  new.repeat_due_day := null;
  return new;
end;
$$;
revoke all on function private.repeat_task() from public, anon, authenticated;


drop trigger tasks_repeat on public.tasks;
create trigger tasks_repeat before update of completed_at, skipped_at on public.tasks
  for each row when (old.completed_at is null and old.skipped_at is null
    and (new.completed_at is not null or new.skipped_at is not null) and old.repeat_frequency is not null)
  execute function private.repeat_task();

create function private.task_archive_fields() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.completed_at is not null and tg_op = 'UPDATE' and old.skipped_at is not null then
    new.skipped_at := null;
  end if;
  if new.completed_at is not null or new.skipped_at is not null then
    new.remind_at := null;
    new.snooze_at := null;
  end if;
  if new.repeat_weekdays is not null and cardinality(new.repeat_weekdays) <>
    (select count(distinct w) from unnest(new.repeat_weekdays) w) then
    raise exception 'Duplicate weekdays';
  end if;
  return new;
end $$;
revoke all on function private.task_archive_fields() from public, anon, authenticated;
create trigger tasks_archive_fields before insert or update on public.tasks
  for each row execute function private.task_archive_fields();

create or replace function private.claim_task_push(at_time timestamptz)
returns table (task_id uuid, task_title text, remind_at timestamptz, attempt integer, subscription jsonb, reminder_kind text)
language sql set search_path = '' as $$
  with local_day as (
    select (at_time at time zone 'Europe/Zagreb')::date as day
  ), due_slots as (
    select day + offset_days as due_date, (day + time '09:00') at time zone 'Europe/Zagreb' as scheduled_at, kind
    from local_day cross join (values (3, 'before_due'), (0, 'due_today'), (-1, 'overdue')) as offsets(offset_days, kind)
  ), candidates as (
    select t.id, t.remind_at as scheduled_at, 'manual'::text as kind, null::date as due_date
    from public.tasks t
    where t.completed_at is null and t.skipped_at is null and t.remind_at <= at_time and t.remind_at > at_time - interval '1 hour'
    union all
    select t.id, t.snooze_at, 'snooze'::text, null::date
    from public.tasks t
    where t.completed_at is null and t.skipped_at is null and t.snooze_at <= at_time and t.snooze_at > at_time - interval '1 hour'
    union all
    select t.id, s.scheduled_at, s.kind, s.due_date
    from due_slots s join public.tasks t on t.due_date = s.due_date
    where t.completed_at is null and t.skipped_at is null and s.scheduled_at <= at_time
  ), distinct_candidates as (
    select distinct on (id, scheduled_at) id, scheduled_at, kind, due_date
    from candidates order by id, scheduled_at, (due_date is null), kind
  ), due as materialized (
    select t.id, t.title, c.scheduled_at, c.kind, p.subscription
    from distinct_candidates c
    join public.tasks t on t.id = c.id
    join private.push_devices p on p.owner_id = t.owner_id
    left join private.task_push_deliveries d on d.task_id = t.id and d.remind_at = c.scheduled_at
    where t.completed_at is null and t.skipped_at is null
      and ((c.kind = 'manual' and t.remind_at = c.scheduled_at) or (c.kind = 'snooze' and t.snooze_at = c.scheduled_at) or t.due_date = c.due_date)
      and (d.task_id is null or (d.retry_at <= at_time and d.attempts < 4))
    order by c.scheduled_at, t.id
    limit 20 for update of t skip locked
  ), claimed as (
    insert into private.task_push_deliveries as d (task_id, remind_at, attempts, retry_at)
    select id, scheduled_at, 1, at_time + interval '2 minutes' from due
    on conflict on constraint task_push_deliveries_pkey do update set
      attempts = d.attempts + 1, retry_at = excluded.retry_at
    where d.retry_at <= at_time and d.attempts < 4
    returning d.task_id, d.remind_at, d.attempts
  )
  select due.id, due.title, due.scheduled_at, claimed.attempts, due.subscription, due.kind
  from due join claimed on claimed.task_id = due.id and claimed.remind_at = due.scheduled_at;
$$;
revoke all on function private.claim_task_push(timestamptz) from public, anon, authenticated;


-- Old clients must refresh before deleting a category.
revoke execute on function public.delete_category(uuid) from public, authenticated, anon;
create function public.delete_category(target_id uuid, expected_version integer) returns void
language plpgsql security invoker set search_path = '' as $$
declare child record; promoted_name text; suffix integer;
begin
  if not public.is_app_owner() then raise exception 'Access denied'; end if;
  perform pg_advisory_xact_lock(742391028);
  perform 1 from public.categories where id = target_id and owner_id = (select auth.uid()) and version = expected_version for update;
  if not found then raise exception 'Category changed' using errcode = '40001'; end if;
  -- Promote children, preserving their content. Resolve a root name collision
  -- with a short stable ID suffix rather than deleting or merging anything.
  for child in select id, name from public.categories where parent_id = target_id and owner_id = (select auth.uid()) order by sort_order, id loop
    promoted_name := child.name; suffix := 0;
    while exists(select 1 from public.categories c where c.owner_id = (select auth.uid()) and c.parent_id is null and lower(btrim(c.name)) = lower(btrim(promoted_name))) loop
      suffix := suffix + 1;
      promoted_name := left(child.name, 60) || ' · ' || left(child.id::text, 8) || case when suffix > 1 then '-' || suffix::text else '' end;
    end loop;
    update public.categories set parent_id = null, name = promoted_name,
      sort_order = (select coalesce(max(sort_order), -1) + 1 from public.categories c where c.owner_id = (select auth.uid()) and c.parent_id is null)
    where id = child.id;
  end loop;
  update public.tasks set category_id = null where category_id = target_id and owner_id = (select auth.uid());
  update public.notes set category_id = null where category_id = target_id and owner_id = (select auth.uid());
  delete from public.categories where id = target_id and owner_id = (select auth.uid());
end $$;

revoke all on function public.delete_category(uuid, integer) from public, anon;
grant execute on function public.delete_category(uuid, integer) to authenticated;

-- One transaction, one authenticated owner. No dynamic SQL or replacement of existing rows.
create function public.restore_empty_backup(snapshot jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare owner uuid := auth.uid();
begin
  if not public.is_app_owner() then raise exception 'Access denied' using errcode = '42501'; end if;
  if snapshot->'formatVersion' is distinct from '7'::jsonb or snapshot->'demo' is distinct from 'false'::jsonb
    or jsonb_typeof(snapshot->'categories') is distinct from 'array'
    or jsonb_typeof(snapshot->'tasks') is distinct from 'array'
    or jsonb_typeof(snapshot->'notes') is distinct from 'array'
    or octet_length(snapshot::text) > 20971520 then raise exception 'Invalid backup'; end if;
  perform pg_advisory_xact_lock(742391028);
  if exists(select from public.categories) or exists(select from public.tasks) or exists(select from public.notes)
    then raise exception 'Recovery target must be empty' using errcode = 'P0002'; end if;

  insert into public.categories(id, owner_id, name, parent_id, icon, color, sort_order, version)
    select (r->>'id')::uuid, owner, r->>'name', (r->>'parentId')::uuid, r->>'icon', r->>'color',
      (r->>'sortOrder')::integer, (r->>'version')::integer
    from jsonb_array_elements(snapshot->'categories') r order by r->>'parentId' nulls first;
  insert into public.tasks(id, owner_id, category_id, title, planned_date, due_date, repeat_frequency,
    repeat_planned_day, repeat_due_day, repeat_weekdays, deferred_until, skipped_at, completed_at, pinned, version)
    select (r->>'id')::uuid, owner, (r->>'categoryId')::uuid, r->>'title',
      (r->>'plannedDate')::date, (r->>'dueDate')::date, r#>>'{recurrence,frequency}',
      (r#>>'{recurrence,plannedDay}')::smallint, (r#>>'{recurrence,dueDay}')::smallint,
      case when r#>'{recurrence,weekdays}' is not null then
        array(select jsonb_array_elements_text(r#>'{recurrence,weekdays}')::smallint) end,
      (r->>'deferredUntil')::date, (r->>'skippedAt')::timestamptz, (r->>'completedAt')::timestamptz,
      (r->>'pinned')::boolean, (r->>'version')::integer
    from jsonb_array_elements(snapshot->'tasks') r;
  insert into public.notes(id, owner_id, category_id, kind, title, body, archived_at, pinned, version)
    select (r->>'id')::uuid, owner, (r->>'categoryId')::uuid, r->>'kind', r->>'title', r->'body',
      (r->>'archivedAt')::timestamptz, (r->>'pinned')::boolean, (r->>'version')::integer
    from jsonb_array_elements(snapshot->'notes') r;
  if (select count(*) from public.tasks) <> jsonb_array_length(snapshot->'tasks')
    or exists(select from jsonb_array_elements(snapshot->'tasks') r join public.tasks t on t.id = (r->>'id')::uuid
      where t.version <> (r->>'version')::integer) then raise exception 'Inconsistent backup'; end if;
end $$;
revoke all on function public.restore_empty_backup(jsonb) from public, anon;
grant execute on function public.restore_empty_backup(jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
