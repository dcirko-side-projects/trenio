begin;

-- Keep the original day numbers for monthly and yearly schedules even
-- when February temporarily reduces a range such as 30–31 to a single date.
alter table public.tasks
  add column repeat_frequency text,
  add column repeat_planned_day smallint,
  add column repeat_due_day smallint,
  add constraint tasks_repeat_range check (
    (repeat_frequency is null and repeat_planned_day is null and repeat_due_day is null) or (
      repeat_frequency is not null and repeat_frequency in ('daily', 'weekly', 'monthly', 'yearly')
      and completed_at is null and (planned_date is not null or due_date is not null)
      and (planned_date is null) = (repeat_planned_day is null)
      and (due_date is null) = (repeat_due_day is null)
      and (planned_date is null or (
        repeat_planned_day between 1 and 31
        and (extract(day from planned_date) = repeat_planned_day or (
          repeat_frequency in ('monthly', 'yearly') and extract(day from planned_date) < repeat_planned_day and extract(day from planned_date + 1) = 1
        ))
      ))
      and (due_date is null or (
        repeat_due_day between 1 and 31
        and (extract(day from due_date) = repeat_due_day or (
          repeat_frequency in ('monthly', 'yearly') and extract(day from due_date) < repeat_due_day and extract(day from due_date + 1) = 1
        ))
      ))
      and (planned_date is null or due_date is null or planned_date < due_date
        or (planned_date = due_date and repeat_planned_day <= repeat_due_day))
    )
  );

create function private.repeat_task() returns trigger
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
    repeat_frequency, repeat_planned_day, repeat_due_day)
  values (old.owner_id, new.category_id, new.title, new.pinned, next_planned, next_due,
    old.repeat_frequency, planned_day, due_day);

  -- Restoring this occurrence (also via a linked checkbox) must not fork the series.
  new.repeat_frequency := null;
  new.repeat_planned_day := null;
  new.repeat_due_day := null;
  return new;
end;
$$;
revoke all on function private.repeat_task() from public, anon, authenticated;

create trigger tasks_repeat before update of completed_at on public.tasks
  for each row when (old.completed_at is null and new.completed_at is not null
    and old.repeat_frequency is not null)
  execute function private.repeat_task();

commit;
