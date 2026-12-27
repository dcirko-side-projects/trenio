-- Set both values in Vault first. Use a separate secret from push.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
do $$
begin
  if (select count(*) from vault.secrets where name in ('trenio_calendar_url','trenio_calendar_cron_secret')) <> 2 then
    raise exception 'Configure calendar scheduling secrets in Vault first';
  end if;
end;
$$;
select cron.schedule('trenio-calendar', '*/2 * * * *', $job$
  update public.calendar_connections set sealed_token = null, email = null, oauth_state = null, expires_at = null,
    verifier = null, approval = null
    where not enabled and expires_at <= now();
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'trenio_calendar_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-trenio-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'trenio_calendar_cron_secret')
    ),
    body := '{"action":"run"}'::jsonb, timeout_milliseconds := 90000
  ) where exists (
    select 1 from public.calendar_connections where enabled and selection_ready and failure is distinct from 'reauthorize'
      and (writeback or revision <> synced_revision or synced_at is null or synced_at < now() - interval '24 hours')
      and (lease_until is null or lease_until < now())
  );
$job$);
