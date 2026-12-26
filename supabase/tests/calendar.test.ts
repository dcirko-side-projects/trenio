import assert from 'node:assert/strict'
import { googleCalendar, projectTasks } from '../functions/calendar-sync/calendar.ts'
import { authorization, scope, tokenBox } from '../functions/calendar-sync/oauth.ts'

const task = { id: 'example', title: 'Ručak', planned: '2027-03-28', due: '2027-10-31' }
const prefs = { plans: true, deadlines: true, categories: null }
const site = 'https://example.invalid'
const desired = projectTasks([task], prefs, 'plan_calendar', site)
const budget = () => ({ left: 60, until: Date.now() + 5000 })

Deno.test('all-day dates, DST, equal dates, filters and deep link', () => {
  const plan = desired.get(task.id)!
  assert.equal(plan.start.date, '2027-03-28')
  assert.equal(plan.end.date, '2027-03-29')
  assert.equal(plan.transparency, 'transparent')
  assert.deepEqual(plan.reminders, { useDefault: false })
  assert.equal(plan.description, site + '/#task=example')
  const same = [{ ...task, planned: task.due }]
  const due = projectTasks(same, prefs, 'due_calendar', site).get(task.id)!
  assert.equal(due.end.date, '2027-11-01')
  assert.equal(due.summary, 'ROK – Ručak')
  assert.equal(projectTasks(same, prefs, 'plan_calendar', site).size, 0)
  assert.equal(projectTasks(same, { ...prefs, deadlines: false }, 'plan_calendar', site).size, 1)
  assert.equal(projectTasks([{ ...task, planned: null }], prefs, 'plan_calendar', site).size, 0)
  assert.equal(projectTasks([{ ...task, due: '2028-02-29' }], prefs, 'due_calendar', site).get(task.id)!.end.date, '2028-03-01')
})

Deno.test('OAuth minimal permissions, PKCE, randomness and account-bound credential storage', () => {
  const config = { id: 'client', secret: 'private-secret', redirect: site }
  const auth = authorization(config)
  const params = new URL(auth.url).searchParams
  assert.equal(params.get('scope'), 'openid email ' + scope)
  assert.equal(params.get('code_challenge_method'), 'S256')
  assert.equal(params.get('access_type'), 'offline')
  assert(!auth.url.includes(auth.verifier) && !auth.url.includes(config.secret))
  assert.notEqual(authorization(config).state, auth.state)
  const key = btoa('z'.repeat(32))
  const box = tokenBox(key, 'owner', 'account')
  const encrypted = box.seal('credential')
  assert.equal(box.open(encrypted), 'credential')
  assert.throws(() => tokenBox(key, 'owner', 'other').open(encrypted))
})

Deno.test('Google retry after lost response, pagination, update, completion, preserving unrelated events', async () => {
  const writes: string[] = []
  let saved: unknown
  const google = googleCalendar('secret', (async (input, init) => {
    const url = new URL(String(input))
    assert.equal(url.pathname, '/calendar/v3/calendars/id%40group/events' + (['PUT','DELETE'].includes(init!.method!) ? '/event' : ''))
    if (init!.method === 'GET') {
      assert.equal(url.searchParams.get('privateExtendedProperty'), 'source=trenio-v1')
      if (!url.searchParams.has('pageToken')) return Response.json({ items: [{ id: 'user-created' }], nextPageToken: 'next' })
      return Response.json({ items: saved ? [saved] : [] })
    }
    writes.push(init!.method!)
    if (init!.method !== 'POST') assert.equal(new Headers(init!.headers).get('if-match'), 'version')
    if (init!.method === 'DELETE') return new Response(null, { status: 204 })
    saved = { ...JSON.parse(String(init!.body)), id: 'event', etag: 'version' }
    if (init!.method === 'POST') throw new Error('Dropped response')
    return Response.json(saved)
  }) as typeof fetch)
  const id = 'id@group'
  await assert.rejects(google.reconcile(id, desired, budget()), /Dropped response/)
  assert(await google.reconcile(id, desired, budget()))
  const updated = projectTasks([{ ...task, title: 'Novi naslov' }], prefs, 'plan_calendar', site)
  assert(!await google.reconcile(id, updated, { ...budget(), left: 0 }))
  assert(await google.reconcile(id, updated, budget()))
  assert(await google.reconcile(id, new Map(), budget()))
  assert.deepEqual(writes, ['POST','PUT','DELETE'])
})
