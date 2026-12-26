begin;

-- Only the Edge Function may access this row, including during OAuth.
create table public.calendar_connections (
  owner_id uuid primary key references private.app_owner(user_id) on delete cascade,
  oauth_state uuid unique,
  verifier text,
  approval uuid,
  expires_at timestamptz,
  account_id text,
  email text,
  sealed_token text,
  enabled boolean not null default false,
  plans boolean not null default true,
  deadlines boolean not null default true,
  categories text[],
  plan_calendar text,
  due_calendar text,
  revision bigint not null default 1,
  synced_revision bigint not null default 0,
  synced_at timestamptz,
  failure text,
  lease uuid,
  lease_until timestamptz,
  check (not enabled or (sealed_token is not null and account_id is not null and email is not null)),
  check (plans or deadlines)
);
alter table public.calendar_connections enable row level security;
revoke all on public.calendar_connections from public, anon, authenticated;
grant select, insert, update on public.calendar_connections to service_role;

-- No network calls from a task transaction. A concurrent change stays pending
-- even if a worker finishes syncing its earlier snapshot.
create function private.queue_calendar_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.calendar_connections set revision = revision + 1
    where owner_id = coalesce(new.owner_id, old.owner_id) and enabled;
  return null;
end;
$$;
revoke all on function private.queue_calendar_sync() from public, anon, authenticated;
create trigger tasks_calendar after insert or update or delete on public.tasks
  for each row execute function private.queue_calendar_sync();

-- One snapshot, including when there are more tasks than the REST row limit.
grant select (owner_id,id,title,category_id,planned_date,deferred_until,due_date,completed_at,skipped_at)
  on public.tasks to service_role;
create function public.calendar_tasks(target uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',t.id,'title',t.title,'planned',coalesce(t.deferred_until,t.planned_date),'due',t.due_date
  ) order by t.id), '[]'::jsonb)
  from public.tasks t join public.calendar_connections c on c.owner_id = t.owner_id
  where c.owner_id = target and c.enabled and t.completed_at is null and t.skipped_at is null
    and (c.categories is null or coalesce(t.category_id::text, 'none') = any(c.categories))
    and coalesce(t.deferred_until,t.planned_date,t.due_date) is not null;
$$;
revoke all on function public.calendar_tasks(uuid) from public, anon, authenticated;
grant execute on function public.calendar_tasks(uuid) to service_role;
commit;
