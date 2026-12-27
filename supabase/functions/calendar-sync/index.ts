import { createClient } from 'npm:@supabase/supabase-js@2.118.0'
import { timingSafeEqual } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { account, authorization, exchange, readScopes, Reauthorize, scope, tokenBox } from './oauth.ts'
import { googleCalendar, GoogleError, projectTasks, summaries, plus, type CalendarTask, type Preferences } from './calendar.ts'

import { edits, plan, requests, resumeCommands, type Change } from './planning.ts'
import { reminderInput } from '../_shared/time.ts'

const url = Deno.env.get('SUPABASE_URL')!
const site = Deno.env.get('CALENDAR_SITE') ?? 'https://trenio.pages.dev'
const key = Deno.env.get('CALENDAR_TOKEN_KEY') ?? ''
const client = {
  id: Deno.env.get('GOOGLE_CALENDAR_CLIENT_ID') ?? '',
  secret: Deno.env.get('GOOGLE_CALENDAR_CLIENT_SECRET') ?? '',
  redirect: url + '/functions/v1/calendar-sync',
}
const cron = Buffer.from(Deno.env.get('CALENDAR_CRON_SECRET') ?? '')
// Only identify configuration problems in server logs. Never log the values.
const validKey = Buffer.from(key, 'base64').length === 32
const ready = Boolean(client.id && client.secret && validKey && cron.length)
if (!client.id || !client.secret) console.error('calendar-sync: missing OAuth credentials')
if (!validKey) console.error('calendar-sync: invalid token key')
if (!cron.length) console.error('calendar-sync: missing scheduler secret')
const options = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, options)
const connections = () => admin.from('calendar_connections')
const headers = {
  'Access-Control-Allow-Origin': site, 'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
}
const reply = (data: unknown, status = 200) => Response.json(data, { headers, status })
const redirect = (result: string) => new Response(null, { status: 303, headers: { ...headers, Location: site + '/#calendar=' + result } })
const now = () => new Date().toISOString()
const expiry = () => new Date(Date.now() + 600000).toISOString()
const available = () => 'lease_until.is.null,lease_until.lt.' + now()

type Connection = Preferences & {
  owner_id: string; enabled: boolean; email: string | null; account_id: string | null
  approval: string | null; sealed_token: string | null; expires_at: string | null; lease_until: string | null
  plan_calendar: string | null; due_calendar: string | null; revision: number; synced_revision: number
  selection_ready: boolean; external_read: boolean; external_ids: string[]; planning_blocked: number
  synced_at: string | null; failure: string | null
}

async function read(owner?: string): Promise<Connection | null> {
  const query = connections().select('*')
  const { data, error } = await (owner ? query.eq('owner_id', owner) : query.eq('enabled', true)).maybeSingle()
  if (error) throw error
  return data
}

function status(row: Connection | null) {
  const pending = row?.approval && row.expires_at && row.expires_at > now()
  if (!row || (!row.enabled && !pending)) return { state: 'off' }
  return {
    state: pending ? 'confirm' : 'on', email: row.email, approval: pending ? row.approval : null,
    selectionReady: !!row.selection_ready, plans: row.plans, deadlines: row.deadlines, categories: row.categories,
    writeback: !!row.writeback, dot: !!row.dot, externalRead: !!row.external_read, externalIds: row.external_ids ?? [],
    blocked: row.planning_blocked ?? 0, synced: row.synced_at, waiting: row.revision !== row.synced_revision,
    busy: !!row.lease_until && row.lease_until > now(), failure: row.failure,
  }
}

async function callback(params: URLSearchParams) {
  const state = params.get('state')
  const code = params.get('code')
  if (!state || !code) return redirect('cancel')
  // Claim exactly once, before exchanging the short-lived code.
  const { data: row, error } = await connections().update({ oauth_state: null })
    .eq('oauth_state', state).gt('expires_at', now())
    .select('owner_id,verifier,account_id,enabled').single()
  if (error || !row?.verifier) return redirect('error')
  const grant = await exchange(client, {
    grant_type: 'authorization_code', code, code_verifier: row.verifier, redirect_uri: client.redirect,
  })
  if (!grant.refresh_token || !grant.scope?.split(' ').includes(scope)) return redirect('error')
  const identity = await account(grant.access_token)
  const external = readScopes.every(s => grant.scope?.split(' ').includes(s))
  if (row.enabled && (row.account_id !== identity.account_id || !external)) return redirect('error')
  const { error: saveError } = await connections().update({
    ...identity, sealed_token: tokenBox(key, row.owner_id, identity.account_id).seal(grant.refresh_token),
    ...(row.enabled ? { external_read: true, expires_at: null } : {
      ...(row.account_id !== identity.account_id ? { plan_calendar: null, due_calendar: null, dot: false, writeback: false } : {}),
      external_read: false, external_ids: [], approval: crypto.randomUUID(), expires_at: expiry(),
    }), verifier: null,
  }).eq('owner_id', row.owner_id).eq('verifier', row.verifier).eq('enabled', row.enabled).select('owner_id').single()
  return redirect(saveError ? 'error' : row.enabled ? 'sources' : 'confirm')
}

async function googleFor(row: Connection) {
  const box = tokenBox(key, row.owner_id, row.account_id!)
  const grant = await exchange(client, { grant_type: 'refresh_token', refresh_token: box.open(row.sealed_token!) })
  if (grant.refresh_token) {
    const { error } = await connections().update({ sealed_token: box.seal(grant.refresh_token) })
      .eq('owner_id', row.owner_id).eq('sealed_token', row.sealed_token!)
    if (error) throw error
  }
  return googleCalendar(grant.access_token)
}

async function sync(owner?: string) {
  const lease = crypto.randomUUID()
  const query = connections().update({ lease, lease_until: new Date(Date.now() + 120000).toISOString() })
    .eq('enabled', true).eq('selection_ready', true).or(available())
  if (owner) query.eq('owner_id', owner)
  const { data, error } = await query.select().maybeSingle()
  if (error) throw error
  if (!data) return
  const row: Connection = data
  async function save(values: Record<string, unknown>) {
    const { error } = await connections().update(values).eq('owner_id', row.owner_id).eq('lease', lease).select('owner_id').single()
    if (error) throw error
  }

  const release = { lease: null, lease_until: null }
  try {
    const google = await googleFor(row)
    async function snapshot(): Promise<CalendarTask[]> {
      const result = await admin.rpc('calendar_tasks', { target: row.owner_id })
      if (result.error || !Array.isArray(result.data) || result.data.some(t => typeof t?.selected !== 'boolean' || typeof t.dueSelected !== 'boolean')) throw new Error('Missing snapshot')
      return result.data
    }
    const budget = { left: 60, until: Date.now() + 45000 }
    const fields = ['plan_calendar', 'due_calendar'] as const
    for (const field of fields) {
      if (!row[field]) {
        row[field] = await google.create(field)
        await save({ [field]: row[field] })
      }
    }
    const calendars = {
      plan_calendar: await google.events(row.plan_calendar!, budget.until, row.dot),
      due_calendar: await google.events(row.due_calendar!, budget.until),
    }
    let tasks = await snapshot()
    let applied = 0
    const apply = async (change: Change) => {
      if (Date.now() >= budget.until) throw new Error('Time limit')
      const result = await admin.rpc('calendar_change', { target: row.owner_id, worker: lease, change })
      if (result.error) throw result.error
      if (result.data) applied++
      return result.data as string | null
    }
    if (row.writeback) {
      for (const change of edits(tasks, row, calendars)) await apply(change)
      if (applied) tasks = await snapshot()
    }
    const local = reminderInput(now())
    const today = local.slice(0, 10)
    let blocked = 0
    let unavailable = false
    if (row.dot) {
      const pending = calendars.plan_calendar.filter(e => !e.extendedProperties?.private?.source &&
        /^(Trenio|Planiraj)(?: \d{1,3})?:/i.test(e.summary ?? ''))
      for (let i = 0; i < pending.length; i += 50) {
        const batch = pending.slice(i, i + 50)
        const receipts = await admin.from('calendar_receipts').select('event_id,initial_etag,task_id')
          .eq('owner_id', row.owner_id).eq('calendar_id', row.plan_calendar!).in('event_id', batch.map(e => e.id))
        if (receipts.error) throw receipts.error
        resumeCommands(batch, receipts.data)
      }
      const commands = requests(calendars.plan_calendar, row.email!, local)
        .filter(c => !c.minutes || c.time.planned <= plus(today, 30))
      if (commands.length) {
        // If a selected calendar is unavailable, do not assume the time is free.
        // Existing tasks and explicit requests can still sync.
        const busy = commands.some(c => c.minutes)
          ? await google.agenda(row.external_ids, today, budget.until).catch(() => { unavailable = true; return [] })
          : []
        const ready = unavailable ? commands.filter(c => !c.minutes) : commands
        blocked = await plan(ready, tasks, busy, calendars.plan_calendar, local, apply)
        tasks = await snapshot()
      }
    }
    for (const field of fields) {
      const events = projectTasks(tasks, row, field, site)
      if (!await google.reconcile(row[field]!, events, budget, calendars[field])) {
        await save({ ...release, failure: 'partial' })
        return
      }
    }
    // Never acknowledge a later concurrent write. Inbound edits queue a final confirmation pass.
    await save({ ...release, failure: unavailable ? 'availability' : null, planning_blocked: blocked, synced_revision: row.revision, synced_at: now() })
  } catch (e) {
    const denied = e instanceof Reauthorize || (e instanceof GoogleError && e.status === 401)
    await save({ ...release, failure: denied ? 'reauthorize' : 'retry' })
  }
}

function validSettings(value: Preferences) {
  return typeof value.plans === 'boolean' && typeof value.deadlines === 'boolean' && (value.plans || value.deadlines) &&
    (value.categories === null || (Array.isArray(value.categories) && value.categories.length > 0 &&
      value.categories.every(id => typeof id === 'string' && /^(none|[a-f0-9-]{36})$/.test(id))))
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers })
  try {
    if (request.method === 'GET') return ready ? await callback(new URL(request.url).searchParams) : redirect('error')
    if (request.method !== 'POST') return reply({}, 405)
    const body = await request.json()
    if (body.action === 'run') {
      const provided = Buffer.from(request.headers.get('x-trenio-cron-secret') ?? '')
      if (!cron.length || provided.length !== cron.length || !timingSafeEqual(cron, provided)) return reply({}, 401)
      if (!ready) return reply({}, 503)
      await sync()
      return reply({ ok: true })
    }

    const auth = request.headers.get('Authorization')
    if (!auth?.startsWith('Bearer ')) return reply({}, 401)
    const user = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { ...options, global: { headers: { Authorization: auth } } })
    const { data: { user: identity } } = await user.auth.getUser(auth.slice(7))
    if (!identity || (await user.rpc('is_app_owner')).data !== true) return reply({}, 403)
    if (!ready) return reply({}, 503)
    const owner = identity.id
    const row = await read(owner)
    if (body.action === 'status') return reply(status(row))
    if (body.action === 'agenda') {
      if (!row?.enabled) return reply({ events: [], reports: [] })
      const today = reminderInput(now()).slice(0, 10)
      const events = row.external_read && row.external_ids.length
        ? await googleFor(row).then(google => google.agenda(row.external_ids, today, Date.now() + 25000)).catch(() => null) : []
      const reports: { title: string; text: string }[] = []
      if (row.dot) {
        const tasks = await admin.rpc('calendar_tasks', { target: owner })
        if (tasks.error) throw tasks.error
        const all = [...summaries(tasks.data, row, today).values()]
        for (const report of [all[0], all[2]]) reports.push({ title: report.summary, text: report.description })
      }
      return reply({ unavailable: !events, events: (events ?? []).map(({ id, title, start, end }) => ({ id, title, start, end })), reports })
    }
    if (body.action === 'sources' && row?.enabled && row.external_read) {
      return reply({ sources: await (await googleFor(row)).sources([row.plan_calendar, row.due_calendar]) })
    }
    if (body.action === 'sync' && (!row?.enabled || !row.selection_ready || (row.lease_until && row.lease_until > now()))) {
      return reply(status(row))
    }
    if (row?.lease_until && row.lease_until > now()) return reply({}, 409)

    if (body.action === 'authorizeRead' && row?.enabled) {
      const flow = authorization(client, true)
      const result = await connections().update({ oauth_state: flow.state, verifier: flow.verifier, expires_at: expiry() })
        .eq('owner_id', owner).eq('enabled', true).or(available()).select('owner_id').single()
      if (result.error) return reply({}, 409)
      return reply({ url: flow.url })
    }
    if (body.action === 'connect') {
      if (row?.enabled) return reply({}, 409)
      const flow = authorization(client)
      const start = { oauth_state: flow.state, verifier: flow.verifier, expires_at: expiry(), approval: null,
        sealed_token: null, email: null, synced_revision: 0, synced_at: null, failure: null }
      const result = row ? await connections().update(start).eq('owner_id', owner).eq('enabled', false).select('owner_id').single()
        : await connections().insert({ owner_id: owner, ...start })
      if (result.error) throw result.error
      return reply({ url: flow.url })
    }
    if (!row) return reply({}, 409)
    if (body.action === 'disconnect') {
      const { error } = await connections().update({
        enabled: false, external_read: false, external_ids: [], sealed_token: null, email: null, approval: null, verifier: null, oauth_state: null,
        expires_at: null, synced_at: null, failure: null,
      }).eq('owner_id', owner).or(available()).select('owner_id').single()
      if (error) return reply({}, 409)
      return reply({ state: 'off' })
    }
    if (body.action === 'save') {
      const externalIds = body.externalIds ?? row.external_ids ?? []
      const writeback = body.writeback ?? row.writeback ?? false
      const dot = body.dot ?? row.dot ?? false
      if (!validSettings(body) || typeof writeback !== 'boolean' || typeof dot !== 'boolean' ||
        (dot && (!writeback || !body.plans || (body.categories && !body.categories.includes('none')))) ||
        !Array.isArray(externalIds) || externalIds.length > 10 || new Set(externalIds).size !== externalIds.length) return reply({}, 400)
      if (externalIds.length) {
        if (!row.enabled || !row.external_read) return reply({}, 403)
        const options = await (await googleFor(row)).sources([row.plan_calendar, row.due_calendar])
        if (!externalIds.every(id => options.some(s => s.id === id))) return reply({}, 400)
      }
      // Older clients cannot confirm a transition that removes existing events.
      const changes = body.selection
      if (!Array.isArray(changes) || !changes.every(item => typeof item?.id === 'string' &&
        Number.isSafeInteger(item.version) && typeof item.selected === 'boolean' && typeof item.dueSelected === 'boolean')) return reply({}, 400)
      const result = await admin.rpc('save_calendar_selection', {
        target: owner, confirmation: body.approval ?? null, changes,
        settings: { plans: body.plans, deadlines: body.deadlines, categories: body.categories, writeback, dot, externalIds },
      })
      if (result.error) return reply({}, 409)
    } else if (body.action !== 'sync' || !row.enabled) return reply({}, 400)
    await sync(owner)
    return reply(status(await read(owner)))
  } catch {
    return request.method === 'GET' ? redirect('error') : reply({}, 503)
  }
})
