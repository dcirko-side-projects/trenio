# Trenio

Trenio is a mobile-first personal organizer for tasks, notes, ideas, and plans, with a secondary desktop layout. It uses React, TypeScript, Vite, Tiptap, Supabase, and Lucide. The hosted PWA is available at [trenio.pages.dev](https://trenio.pages.dev/).

## Features

- Organize items by category and keep pinned items in the Current view.
- Review scheduled and overdue tasks in Today, which uses the Europe/Zagreb time zone.
- Use **Nadolazeće** for the next 7 or 30 days starting tomorrow, ordered by the earliest planned date or deadline in that window.
- Repeat tasks daily, weekly, monthly, or yearly. Completion archives the current task and creates one successor, advancing both dates by one interval even if overdue.
- Receive individual mobile push reminders three days before a deadline, on the deadline, and on the first overdue day. Each reminder displays the task name and opens the task on tap.
- Turn lines into plan steps, create linked tasks from saved checkboxes, and keep completion in sync.
- Convert ideas into plans while preserving their content.
- Search names, content, and categories without case or accent sensitivity. Enable archive search to include completed or archived items.
- Sync selected tasks and their deadlines to two Google calendars, also visible in Samsung Calendar. Optionally enable timed plans, inbound edits, external events and Dot commands in the calendar panel.
- Export current and archived data as JSON.

The hosted app uses a single owner account. Initial sign-in requires internet access. Local development defaults to a clearly marked in-memory demo when Supabase is unconfigured. Demo edits disappear on refresh. Supabase storage checks record versions before accepting changes, so an older edit cannot silently overwrite a newer one.

The production release of 19 December 2026 adds deferral, skipped occurrences, weekday selection, dated archives and a device notification inbox with a 15-minute snooze. Production already has `20261219091714_task_workflows_and_recovery.sql`, recorded by Supabase as `20261219094537_task_workflows_and_recovery`. Do not reapply it. Refresh tabs opened before the release. The earlier unversioned category deletion RPC is disabled for clients.

On a trusted device, enable **Više mogućnosti → Podaci i kopije → Uključi rad bez mreže** while online. With a valid session, offline viewing and local drafts are available after the app shell is installed. Open each local draft and save it after reconnecting. Signing out clears local drafts, the cached snapshot, the selected backup folder and the device subscription.

## Run locally

Use Node.js 20.19+ or 22.12+ with npm. From the repository root:

```powershell
npm ci
npm run dev
```

Open the URL printed by Vite, usually http://127.0.0.1:5173.

## Connect a new Supabase project

1. Create a Supabase project and apply the SQL files in [supabase/migrations](supabase/migrations/) in filename order. Apply each migration once to the new database.
2. Create an owner account in Supabase Authentication and disable public signup. Insert the owner's Auth UUID into `private.app_owner` as described in the [technical documentation](docs/TECHNICAL.md).
3. Copy `.env.example` to `.env` and set the project URL and public publishable key. Keep administrator, secret, and service-role keys out of the frontend.
4. Restart Vite. Verify that the owner can save and reopen entries and that anonymous and secondary accounts cannot read the owner's data.

### Enable push reminders

Apply the task push migration and deploy the `dispatch-task-push` Edge Function with `supabase/config.toml`. Set `TASK_PUSH_PUBLIC_KEY`, `TASK_PUSH_PRIVATE_KEY`, and `TASK_PUSH_CRON_SECRET` as Edge Function secrets. Reuse the VAPID key pair on subsequent deployments to preserve subscriptions. Store the function's full HTTPS URL as `trenio_push_function_url` and the same scheduling secret as `trenio_push_cron_secret` in Vault. Apply `supabase/setup/schedule_task_push.sql`. Set only the public VAPID key as `VITE_TASK_PUSH_PUBLIC_KEY` for the frontend build.

On the phone, open **Više mogućnosti** → **Push obavijesti**, select **Uključi push na ovom uređaju**, and grant permission once. Tasks with a deadline have automatic reminders at 09:00 Europe/Zagreb. An extra reminder is available under **Dodatni podsjetnik** on a task. The most recently enabled device receives the reminders. Verify delivery with Trenio closed and tap the notification to confirm that it opens the task.

### Calendar setup

Production records the split selection migration as 20261227202303_calendar_plan_and_deadline. Do not reapply it. On other installations apply 20261227201812_calendar_plan_and_deadline.sql after the selection migration, then deploy the updated function and frontend. Existing selections are inherited for both dates.

Production records the selection migration as 20261227153044_calendar_selection. Do not reapply it. On other installations apply 20261227151529_calendar_selection.sql after scheduling, with sync paused during the upgrade. Deploy calendar-sync with the shared time module and update the named Cron job before resuming. Use **Sinkroniziraj** on the overview to confirm the first selection. Until then both directions of task sync are paused. New tasks default to off. Under **Prikaži u kalendaru**, select **Planirani zadatak**, **Rok**, both or neither. Both events can share the same day.

The scheduling changes were deployed on 27 December. Production records the migration as `20261227095248_calendar_scheduling`. Do not reapply it. Existing systems need a validated backup and a rehearsal before applying `20261227092954_calendar_scheduling.sql`. Deploy the function with its shared time module, rerun the named Cron setup to poll inbound changes, then deploy the frontend. The default configuration stays outbound only. Complete a successful sync before testing inbound edits so events carry the task version.

For optional external calendars configure [Google's read scopes](https://developers.google.com/workspace/calendar/api/auth) `calendar.calendarlist.readonly` and `calendar.events.readonly` in addition to the base scopes. Review Google consent requirements before release. In the calendar panel authorize the same account, select calendars and save. Check the owner-only agenda and verify that the two managed calendars are excluded.

Enable writeback, plans and uncategorized tasks before enabling Dot. Ask Dot to create an event named `Trenio: Test` in the Trenio calendar, or an all-day `Planiraj 45: Test` on a day within the next 30 days. Use a simple owner-created event without guests. Move the resulting plan and add `Odgodi:` before its title in the same edit to defer it without rescheduling the series. Verify a single task, both in-app reports and the absence of duplicates after a second sync. Reports stay in Trenio. No Dot messages are scheduled.

Production was checked on 27 December with only the primary external calendar selected. The owner granted the additional read scopes. Google marks `calendar.events.readonly` as sensitive and unverified. A Dot request produced a single timed task. A Samsung move reached Trenio and an edited duration reached Google. The owner confirmed that Dot read the weekly report. Both temporary test entries were removed.

### Base connection

1. For an existing installation without calendar support, test `20261225161316_calendar_sync.sql` on a copy first. Production already records it as `20261225163656_calendar_sync`. Do not reapply it. Keep the existing push schedule.
2. In Google Cloud enable Google Calendar API. In Google Auth Platform configure an external app, add the owner as a test user and create a Web application OAuth client. Register exactly `https://<project-ref>.supabase.co/functions/v1/calendar-sync` as the redirect URI. Scopes are `openid`, `email` and `https://www.googleapis.com/auth/calendar.app.created`. [Google's testing mode](https://developers.google.com/identity/protocols/oauth2#expiration) expires these refresh tokens after seven days. Review publishing requirements before relying on long-term sync.
3. Set Edge secrets `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET`, `CALENDAR_TOKEN_KEY` (32 random bytes encoded in standard base64) and an independent random `CALENDAR_CRON_SECRET`. Do not put them in Vite, the repository or logs. Keep the wrapping key stable across deployments. `CALENDAR_SITE` defaults to https://trenio.pages.dev without a trailing slash.
4. Deploy the whole `calendar-sync` function with the project's config. In Vault set `trenio_calendar_url` to the exact redirect URI and `trenio_calendar_cron_secret` to the matching scheduling secret. Run [the Cron setup](supabase/setup/schedule_calendar_sync.sql). Reject anonymous status and invalid Cron requests before enabling sync. Deploy the frontend.
5. Before linking, check that a GET to the callback without parameters redirects to `/#calendar=cancel`. A redirect to `/#calendar=error` on this empty request indicates incomplete configuration. Check the function startup logs. Verify that the Cron secret is nonempty and matches Vault. A scheduled run with no active connections skips the HTTP call and cannot verify the secret.
6. On the phone use **Više mogućnosti → Kalendar → Poveži Google račun**. Return to this panel within ten minutes, verify the Google account and choose individual tasks and category filters before confirming. Test first with one synthetic category. In Samsung Calendar enable both calendars under that Google account and sync. Verify equal dates, changing a date, completion and restoring. Check the Samsung widget and ask Dot to list both calendars and read the test event if connected separately.
7. For a production deployment use the public [app description](https://trenio.pages.dev/o-aplikaciji/), [privacy policy](https://trenio.pages.dev/privatnost/) and [terms](https://trenio.pages.dev/uvjeti/) on the deployment's own domain under Branding. Publish the OAuth app under Audience. Reconnect the same account after switching from Testing to obtain a production grant. Confirm both calendars and the category selection.
8. Disconnecting clears the stored credential and leaves the Google calendars intact. Revoke the grant separately in the Google account if desired. Changes to exported items in another app may be overwritten. Connection settings and credentials are excluded from backups.

Run `deno check --no-config --no-lock --node-modules-dir=none supabase/functions/calendar-sync/index.ts` and `deno test --no-config --no-lock supabase/tests/calendar.test.ts`. Run the SQL test against an isolated migrated database with an assigned owner and a Supabase-style service role with BYPASSRLS.

## Checks and build

```powershell
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run test:connected
npm run test:offline
npm run check:public-access
npm run build
npm run preview
```

The demo and connected Playwright checks use isolated local servers. The public-access check uses the configured Supabase public API to verify that anonymous table access and public registration are denied. The build is output to `dist/`. The production site uses Cloudflare Pages Direct Upload. See the original release notes below for the Wrangler command and release verification.

## Backups

Format 10 preserves independent plan and deadline selections. The reader also accepts formats 1–9. Recovery requires all migrations in order.

Under **Podaci i kopije**, preview and restore a validated export into an empty account. The same panel allows you to select the private OneDrive backup directory on a laptop. The app writes a verified file immediately, then checks weekly eligibility on startup, when reconnecting and hourly while open. Folder permissions may need renewal. Cloud sync is handled by OneDrive. Local verification covers the file on disk. Existing files are retained.

Use the app menu to export a fresh JSON backup, including archived items. Keep backups private. Use `npm run backup:prepare -- 'C:/path/trenio-backup.json'` to validate the export and generate a SQL rehearsal for temporary tables. The `--restore-empty` option generates a separate script for an empty, configured database. Confirm the target project and owner before running it. The restore script stops if it finds existing data. Generated SQL is stored in the ignored `.local/` directory. The backup size limit is 10 MB.

Local drafts, push subscriptions, manual reminders, snoozed reminders and delivery records are excluded. Automatic reminders follow restored due dates.

## Documentation

- [Product and MVP](docs/PRODUCT.md)
- [Technical architecture](docs/TECHNICAL.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Roadmap](docs/ROADMAP.md)
- [Current state](docs/CURRENT_STATE.md)
- [Original Croatian README with detailed setup, deployment, backup, and acceptance notes](https://github.com/dcirko-side-projects/trenio/blob/3932c30dc4652865a8c040790e522b67712aa1c3/README.md)
