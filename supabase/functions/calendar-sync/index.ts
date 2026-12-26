import { createClient } from 'npm:@supabase/supabase-js@2.118.0'
import { timingSafeEqual } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { account, authorization, exchange, Reauthorize, scope, tokenBox } from './oauth.ts'
import { googleCalendar, GoogleError, projectTasks, type Calendar, type Preferences } from './calendar.ts'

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
    plans: row.plans, deadlines: row.deadlines, categories: row.categories,
    synced: row.synced_at, waiting: row.revision !== row.synced_revision,
    busy: !!row.lease_until && row.lease_until > now(), failure: row.failure,
  }
}

async function callback(params: URLSearchParams) {
  const state = params.get('state')
  const code = params.get('code')
  if (!state || !code) return redirect('cancel')
  // Claim exactly once, before exchanging the short-lived code.
  const { data: row, error } = await connections().update({ oauth_state: null })
    .eq('oauth_state', state).eq('enabled', false).gt('expires_at', now())
    .select('owner_id,verifier,account_id').single()
  if (error || !row?.verifier) return redirect('error')
  const grant = await exchange(client, {
    grant_type: 'authorization_code', code, code_verifier: row.verifier, redirect_uri: client.redirect,
  })
  if (!grant.refresh_token || !grant.scope?.split(' ').includes(scope)) return redirect('error')
  const identity = await account(grant.access_token)
  const { error: saveError } = await connections().update({
    ...identity, sealed_token: tokenBox(key, row.owner_id, identity.account_id).seal(grant.refresh_token),
    ...(row.account_id !== identity.account_id ? { plan_calendar: null, due_calendar: null } : {}),
    approval: crypto.randomUUID(), verifier: null, expires_at: expiry(),
  }).eq('owner_id', row.owner_id).eq('verifier', row.verifier).eq('enabled', false).select('owner_id').single()
  return redirect(saveError ? 'error' : 'confirm')
}

async function sync(owner?: string) {
  const lease = crypto.randomUUID()
  const query = connections().update({ lease, lease_until: new Date(Date.now() + 120000).toISOString() })
    .eq('enabled', true).or(available())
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
    const box = tokenBox(key, row.owner_id, row.account_id!)
    const grant = await exchange(client, { grant_type: 'refresh_token', refresh_token: box.open(row.sealed_token!) })
    if (grant.refresh_token) await save({ sealed_token: box.seal(grant.refresh_token) })
    const google = googleCalendar(grant.access_token)
    const snapshot = await admin.rpc('calendar_tasks', { target: row.owner_id })
    if (snapshot.error || !Array.isArray(snapshot.data)) throw new Error('Missing snapshot')
    const budget = { left: 60, until: Date.now() + 45000 }
    for (const field of ['plan_calendar', 'due_calendar'] as Calendar[]) {
      let id = row[field]
      if (!id) {
        id = await google.create(field)
        await save({ [field]: id })
      }
      const events = projectTasks(snapshot.data, row, field, site)
      if (!await google.reconcile(id, events, budget)) {
        await save({ ...release, failure: 'partial' })
        return
      }
    }
    await save({ ...release, failure: null, synced_revision: row.revision, synced_at: now() })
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
    if (row?.lease_until && row.lease_until > now()) return reply({}, 409)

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
        enabled: false, sealed_token: null, email: null, approval: null, verifier: null, oauth_state: null,
        expires_at: null, synced_at: null, failure: null,
      }).eq('owner_id', owner).or(available()).select('owner_id').single()
      if (error) return reply({}, 409)
      return reply({ state: 'off' })
    }
    if (body.action === 'save') {
      if (!validSettings(body)) return reply({}, 400)
      const query = connections().update({
        enabled: true, plans: body.plans, deadlines: body.deadlines, categories: body.categories,
        approval: null, expires_at: null, synced_revision: 0, failure: null,
      }).eq('owner_id', owner).or(available())
      if (body.approval) query.eq('enabled', false).eq('approval', body.approval).gt('expires_at', now())
      else query.eq('enabled', true)
      if ((await query.select('owner_id').single()).error) return reply({}, 409)
    } else if (body.action !== 'sync' || !row.enabled) return reply({}, 400)
    await sync(owner)
    return reply(status(await read(owner)))
  } catch {
    return request.method === 'GET' ? redirect('error') : reply({}, 503)
  }
})
