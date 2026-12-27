begin;

-- Keep the existing flag for plans. NULL inherits the former combined choice
-- for legacy records, without rewriting tasks or advancing their versions.
alter table public.tasks add column calendar_due_selected boolean;
grant select(calendar_due_selected), insert(calendar_due_selected), update(calendar_due_selected)
  on public.tasks to service_role;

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
    repeat_frequency, repeat_planned_day, repeat_due_day, repeat_weekdays, calendar_selected, calendar_due_selected, start_time, duration_minutes)
  values (old.owner_id, new.category_id, new.title, new.pinned, next_planned, next_due,
    old.repeat_frequency, planned_day, due_day, old.repeat_weekdays, new.calendar_selected, new.calendar_due_selected, old.start_time, old.duration_minutes);

  -- Restoring this occurrence (also via a linked checkbox) must not fork the series.
  new.repeat_weekdays := null;
  new.repeat_frequency := null;
  new.repeat_planned_day := null;
  new.repeat_due_day := null;
  return new;
end;
$$;
revoke all on function private.repeat_task() from public, anon, authenticated;


create or replace function public.restore_empty_backup(snapshot jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare owner uuid := auth.uid();
begin
  if not public.is_app_owner() then raise exception 'Access denied' using errcode = '42501'; end if;
  if (snapshot->'formatVersion' is distinct from '7'::jsonb and snapshot->'formatVersion' is distinct from '8'::jsonb
      and snapshot->'formatVersion' is distinct from '9'::jsonb and snapshot->'formatVersion' is distinct from '10'::jsonb)
    or snapshot->'demo' is distinct from 'false'::jsonb
    or jsonb_typeof(snapshot->'categories') is distinct from 'array'
    or jsonb_typeof(snapshot->'tasks') is distinct from 'array'
    or jsonb_typeof(snapshot->'notes') is distinct from 'array'
    or octet_length(snapshot::text) > 20971520 then raise exception 'Invalid backup'; end if;
  if exists (select from jsonb_array_elements(snapshot->'tasks') r where r ? 'calendarSelected'
    and (snapshot->>'formatVersion' <> '9' or jsonb_typeof(r->'calendarSelected') <> 'boolean'))
    then raise exception 'Invalid calendar selection'; end if;
  if exists (select from jsonb_array_elements(snapshot->'tasks') r where (r ? 'calendarPlan' or r ? 'calendarDue')
    and (snapshot->>'formatVersion' <> '10' or jsonb_typeof(r->'calendarPlan') is distinct from 'boolean'
      or jsonb_typeof(r->'calendarDue') is distinct from 'boolean'))
    then raise exception 'Invalid calendar flags'; end if;
  perform pg_advisory_xact_lock(742391028);
  if exists(select from public.categories) or exists(select from public.tasks) or exists(select from public.notes)
    then raise exception 'Recovery target must be empty' using errcode = 'P0002'; end if;

  insert into public.categories(id, owner_id, name, parent_id, icon, color, sort_order, version)
    select (r->>'id')::uuid, owner, r->>'name', (r->>'parentId')::uuid, r->>'icon', r->>'color',
      (r->>'sortOrder')::integer, (r->>'version')::integer
    from jsonb_array_elements(snapshot->'categories') r order by r->>'parentId' nulls first;
  insert into public.tasks(id, owner_id, category_id, title, calendar_selected, calendar_due_selected, start_time, duration_minutes, planned_date, due_date, repeat_frequency,
    repeat_planned_day, repeat_due_day, repeat_weekdays, deferred_until, skipped_at, completed_at, pinned, version)
    select (r->>'id')::uuid, owner, (r->>'categoryId')::uuid, r->>'title',
      coalesce((r->>'calendarPlan')::boolean,(r->>'calendarSelected')::boolean,false),
      coalesce((r->>'calendarDue')::boolean,(r->>'calendarSelected')::boolean,false),
      r->>'startTime', (r->>'durationMinutes')::smallint, (r->>'plannedDate')::date, (r->>'dueDate')::date, r#>>'{recurrence,frequency}',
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

-- Keep unselected tasks available for the in-app agenda and free-slot calculation.
create or replace function public.calendar_tasks(target uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',t.id,'selected',t.calendar_selected,'dueSelected',coalesce(t.calendar_due_selected,t.calendar_selected),
    'version',t.version,'startTime',t.start_time,'durationMinutes',t.duration_minutes,
    'title',t.title,'planned',coalesce(t.deferred_until,t.planned_date),'due',t.due_date
  ) order by t.id), '[]'::jsonb)
  from public.tasks t join public.calendar_connections c on c.owner_id = t.owner_id
  where c.owner_id = target and c.enabled and t.completed_at is null and t.skipped_at is null
    and (c.categories is null or coalesce(t.category_id::text, 'none') = any(c.categories))
    and coalesce(t.deferred_until,t.planned_date,t.due_date) is not null;
$$;
revoke all on function public.calendar_tasks(uuid) from public, anon, authenticated;
grant execute on function public.calendar_tasks(uuid) to service_role;

-- Apply both calendars together, guarded by the version exported to Google and the active lease.
create or replace function public.calendar_change(target uuid, worker uuid, change jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  c public.calendar_connections%rowtype;
  result uuid;
  day date := (change->>'planned')::date;
  defer boolean := coalesce((change->>'defer')::boolean,false);
  deadline date := (change->>'due')::date;
begin
  perform pg_advisory_xact_lock(742391028);
  select * into c from public.calendar_connections
    where owner_id = target and enabled and selection_ready and writeback and lease = worker and lease_until > now() for update;
  if not found then raise exception 'Invalid synchronization lease'; end if;
  if change ? 'event' then
    if not c.dot or c.plan_calendar is null then raise exception 'Import disabled'; end if;
    insert into public.calendar_receipts(owner_id,calendar_id,event_id,initial_etag)
      values(target,c.plan_calendar,change->>'event',change->>'etag') on conflict do nothing returning task_id into result;
    if not found then
      return (select task_id from public.calendar_receipts
        where owner_id = target and calendar_id = c.plan_calendar and event_id = change->>'event');
    end if;
    insert into public.tasks(id,owner_id,title,planned_date,start_time,duration_minutes,calendar_selected,calendar_due_selected)
      values(result,target,change->>'title',day,change->>'startTime',(change->>'durationMinutes')::smallint,true,false);
  else
    update public.tasks t set
      title = case when c.dot and change ? 'title' then change->>'title' else title end,
      planned_date = case when day is not null and deferred_until is null and not defer then day else planned_date end,
      deferred_until = case when defer or deferred_until is not null then coalesce(day,deferred_until) end,
      start_time = case when day is not null then change->>'startTime' else start_time end,
      duration_minutes = case when day is not null then (change->>'durationMinutes')::smallint else duration_minutes end,
      due_date = coalesce(deadline,due_date),
      repeat_planned_day = case when repeat_frequency is not null and not defer and deferred_until is null and day <> planned_date
        then extract(day from day) else repeat_planned_day end,
      repeat_due_day = case when repeat_frequency is not null and deadline <> due_date
        then extract(day from deadline) else repeat_due_day end
    where owner_id = target and id = (change->>'id')::uuid and version = (change->>'version')::integer
      and completed_at is null and skipped_at is null
      and (c.categories is null or coalesce(category_id::text,'none') = any(c.categories))
      and (day is not null or deadline is not null or (c.dot and change ? 'title'))
      and ((day is null and not (change ? 'title')) or
        (c.plans and calendar_selected and coalesce(deferred_until,planned_date) is not null))
      and (deadline is null or (c.deadlines and coalesce(calendar_due_selected,calendar_selected) and due_date is not null))
    returning id into result;
  end if;
  return result;
exception when check_violation then
  -- In particular, do not invalidate a recurring range after a move.
  return null;
end $$;
revoke all on function public.calendar_change(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.calendar_change(uuid,uuid,jsonb) to service_role;

-- Commit the filters and only the changed task flags together, before acquiring the Google lease.
create or replace function public.save_calendar_selection(target uuid, confirmation uuid, settings jsonb, changes jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare affected integer;
begin
  perform pg_advisory_xact_lock(742391028);
  update public.calendar_connections set
    enabled = true, selection_ready = true, approval = null, expires_at = null, failure = null,
    synced_revision = 0, plans = (settings->>'plans')::boolean, deadlines = (settings->>'deadlines')::boolean,
    writeback = (settings->>'writeback')::boolean, dot = (settings->>'dot')::boolean,
    external_ids = array(select jsonb_array_elements_text(settings->'externalIds')),
    categories = case when settings->'categories' <> 'null'::jsonb
      then array(select jsonb_array_elements_text(settings->'categories')) end
  where owner_id = target and (lease_until is null or lease_until < now())
    and ((enabled and confirmation is null) or (not enabled and approval = confirmation and expires_at > now()));
  if not found then raise exception 'Calendar unavailable'; end if;

  update public.tasks t set calendar_selected = c.selected, calendar_due_selected = c."dueSelected"
  from jsonb_to_recordset(changes) as c(id uuid, version integer, selected boolean, "dueSelected" boolean)
  where t.owner_id = target and t.id = c.id and t.version = c.version and c."dueSelected" is not null
    and t.completed_at is null and t.skipped_at is null;
  get diagnostics affected = row_count;
  if affected is distinct from jsonb_array_length(changes) then raise exception 'Selection conflict'; end if;
end $$;
revoke all on function public.save_calendar_selection(uuid,uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.save_calendar_selection(uuid,uuid,jsonb,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
