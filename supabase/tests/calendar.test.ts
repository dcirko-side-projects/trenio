import assert from 'node:assert/strict'
import { googleCalendar, projectTasks, summaries, type Event } from '../functions/calendar-sync/calendar.ts'
import { authorization, scope, tokenBox, readScopes } from '../functions/calendar-sync/oauth.ts'

import { edits, freeSlot, requests, resumeCommands, plan, type Change } from '../functions/calendar-sync/planning.ts'

const task = { selected: true, dueSelected: true, id: 'example', title: 'Ručak', planned: '2027-03-28', due: '2027-10-31' }
const prefs = { plans: true, deadlines: true, categories: null }
const site = 'https://example.invalid'
const desired = projectTasks([task], prefs, 'plan_calendar', site)
const budget = () => ({ left: 60, until: Date.now() + 5000 })

Deno.test('selection gates both exports and inbound edits, while local reports retain unselected tasks', () => {
  const hidden = { ...task, selected: false, dueSelected: false, version: 3 }
  for (const field of ['plan_calendar', 'due_calendar'] as const) {
    assert.equal(projectTasks([hidden], prefs, field, site).size, 0)
  }
  const event = { ...projectTasks([{ ...hidden, selected: true }], prefs, 'plan_calendar', site).get(task.id)!,
    id: 'existing', etag: 'v', start: { date: '2027-03-30' }, end: { date: '2027-03-31' } }
  assert.deepEqual(edits([hidden], prefs, { plan_calendar: [event], due_calendar: [] }), [])
  assert.match(summaries([hidden], prefs, task.planned).get('day-' + task.planned)!.description, /Ručak/)
})

Deno.test('recolors the existing deadline once and removes only managed, deselected events and reports', async () => {
  const due = projectTasks([task], prefs, 'due_calendar', site)
  const writes: string[] = []
  const google = googleCalendar('secret', (async (input, init) => {
    writes.push(init!.method + ' ' + String(input).split('/').pop())
    if (init!.method === 'DELETE') return new Response(null, { status: 204 })
    assert.equal(JSON.parse(String(init!.body)).colorId, '11')
    return Response.json({})
  }) as typeof fetch)
  const current = { ...due.get(task.id)!, id: 'deadline', etag: 'v' }
  const report = { ...summaries([task], prefs, task.planned).get('day-' + task.planned)!, id: 'report', etag: 'r' }
  assert(await google.reconcile('id', due, budget(), [{ ...current, colorId: undefined }]))
  assert(await google.reconcile('id', due, budget(), [current]))
  assert(await google.reconcile('id', new Map(), budget(), [current, report, { id: 'other', etag: 'other' }]))
  assert.deepEqual(writes, ['PUT deadline', 'DELETE deadline', 'DELETE report'])
})

Deno.test('all-day dates, DST, equal dates, filters and deep link', () => {
  const plan = desired.get(task.id)!
  assert.equal(plan.colorId, '9')
  assert.equal(plan.start.date, '2027-03-28')
  assert.equal(plan.end.date, '2027-03-29')
  assert.equal(plan.transparency, 'transparent')
  assert.deepEqual(plan.reminders, { useDefault: false })
  assert.equal(plan.description, site + '/#task=example')
  const same = [{ ...task, planned: task.due }]
  const due = projectTasks(same, prefs, 'due_calendar', site).get(task.id)!
  assert.equal(due.colorId, '11')
  assert.equal(due.end.date, '2027-11-01')
  assert.equal(due.summary, 'ROK – Ručak')
  assert.equal(projectTasks(same, prefs, 'plan_calendar', site).size, 1)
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


Deno.test('timed tasks preserve Zagreb time, cross DST, keep same-day deadlines and report the current week', () => {
  const timed = { ...task, due:task.planned, startTime:'01:45', durationMinutes:45, version:2 }
  const event = projectTasks([timed], prefs, 'plan_calendar', site).get(task.id)!
  assert.equal(event.start.dateTime,'2027-03-28T00:45:00.000Z')
  assert.equal(event.end.dateTime,'2027-03-28T01:30:00.000Z')
  assert.equal(event.transparency,'opaque')
  const reports = summaries([timed],prefs,task.planned)
  assert.equal(reports.size,4)
  assert.equal(reports.get('week-2027-03-22')!.start.dateTime,'2027-03-22T07:00:00.000Z')
  assert.equal(reports.get('day-2027-03-28')!.start.dateTime,'2027-03-28T06:00:00.000Z')
  assert.match(reports.get('week-2027-03-22')!.description,/Rok · Ručak/)
  assert.doesNotMatch(reports.get('week-2027-03-29')!.description,/Ručak/)
})

Deno.test('inbound edits merge both calendars, refuse stale versions and ignore removed events', () => {
  const current = { ...task, version:3 }
  const event = (due:boolean) => ({...projectTasks([current],prefs,due?'due_calendar':'plan_calendar',site).get(task.id)!, id:'x',etag:'etag'})
  const moved = {...event(false),summary:'Novo',start:{dateTime:'2027-03-29T11:00:00+02:00'},end:{dateTime:'2027-03-29T10:15:00Z'}}
  const data = {plan_calendar:[moved],due_calendar:[{...event(true),start:{date:'2027-11-02'},end:{date:'2027-11-03'}}]}
  assert.deepEqual(edits([current],{...prefs,dot:true},data),[{id:task.id,version:3,planned:'2027-03-29',startTime:'11:00',durationMinutes:75,title:'Novo',due:'2027-11-02'}])
  const postponed = { ...moved, summary:'Odgodi: Ručak' }
  const [change] = edits([current],{...prefs,dot:true},{...data,plan_calendar:[postponed]})
  assert.equal(change.defer,true)
  assert.equal(change.title,undefined)
  assert.deepEqual(edits([{...current,version:4}],prefs,data),[])
  assert.deepEqual(edits([current],prefs,{plan_calendar:[],due_calendar:[]}),[])
  assert.deepEqual(edits([current],prefs,{plan_calendar:[event(false)],due_calendar:[]}),[])
})

Deno.test('Dot accepts only owner commands and fills gaps without double booking or crossing 20:00',async()=>{
  const now='2027-04-04T07:00'
  const owner='me@example.invalid'
  const cmd: Event = { creator:{email:owner}, id:'a',etag:'v',summary:'Planiraj: Test',start:{date:'2027-04-04'},end:{date:'2027-04-05'} }
  const events=[cmd,{...cmd,id:'b',summary:'Planiraj 45: Drugi'}, {...cmd,id:'c',summary:'Trenio: Treći'},
    {...cmd,id:'d',creator:{email:'other@example.invalid'}}, {...cmd,id:'e',attendees:[{}]}]
  const commands = requests(events,owner,now)
  assert.equal(commands.length,3)
  const changes:Change[]=[]
  const busy=[{id:'ext',calendar:'ext',title:'Busy',busy:true,start:'2027-04-04T08:00',end:'2027-04-04T09:00'}]
  assert.equal(await plan(commands,[{...task,planned:'2027-04-04',startTime:'09:15',durationMinutes:15}],busy,[],now,
    async change => { changes.push(change); return 'id-'+change.event }),0)
  assert.deepEqual(changes.map(c=>[c.title,c.startTime,c.durationMinutes]),[['Treći',null,null],['Test','09:30',30],['Drugi','10:00',45]])
  assert.equal(requests(events,owner,now).length,0)
  assert.equal(freeSlot('2027-04-04',30,[],'2027-04-04T19:30'),'19:30')
  assert.equal(freeSlot('2027-04-04',30,[],'2027-04-04T19:31'),undefined)
  assert.equal(freeSlot('2027-04-04',30,[{start:'2027-04-04',end:'2027-04-05'}],now),undefined)
})

Deno.test('optional read scopes, selected external calendars, recurring instances and duplicate filtering',async()=>{
  const auth = authorization({id:'c',secret:'s',redirect:site},true)
  for(const s of readScopes) assert(new URL(auth.url).searchParams.get('scope')!.includes(s))
  const google=googleCalendar('token',(async(input,init)=>{
    assert.equal(init?.method,'GET')
    const url=new URL(String(input))
    if(url.pathname.endsWith('calendarList')) return Response.json({items:[{id:'own'},{id:'ext',summary:'A'}]})
    assert.equal(url.searchParams.get('singleEvents'),'true')
    assert.equal(url.searchParams.get('timeMin'),'2027-03-27T23:00:00.000Z')
    const item={id:'a',iCalUID:'series',start:{date:'2027-03-28'},end:{date:'2027-03-29'}}
    return Response.json({items:[item,{...item,start:{date:'2027-03-29'},end:{date:'2027-03-30'}},
      {...item,iCalUID:'other',status:'cancelled'},{...item,iCalUID:'managed',extendedProperties:{private:{source:'trenio-v1'}}}]})
  }) as typeof fetch)
  assert.deepEqual(await google.sources(['own']),[{id:'ext',summary:'A'}])
  assert.equal((await google.agenda(['ext','other'],'2027-03-28',Date.now()+1000)).length,2)
})

Deno.test('retry adopts an unchanged command after a lost commit response, without creating or deleting other events', async () => {
  const cmd: Event = { creator:{email:'test@example.invalid'}, id:'a',etag:'v',summary:'Planiraj: Test',start:{date:'2027-04-04'},end:{date:'2027-04-05'} }
  const edited = { ...cmd, id:'b', etag:'v2' }
  const events = [cmd,edited]
  resumeCommands(events, events.map(event => ({event_id:event.id,initial_etag:'v',task_id:task.id})))
  assert.equal(requests(events,'test@example.invalid','2027-04-04T07:00').length,0)
  const writes:string[]=[]
  const google=googleCalendar('token',(async(input,init)=>{
    assert.equal(new Headers(init!.headers).get('if-match'),'v')
    writes.push(init!.method + ' ' + new URL(String(input)).pathname)
    return Response.json({})
  }) as typeof fetch)
  assert(await google.reconcile('id',desired,budget(),events))
  assert.deepEqual(writes,['PUT /calendar/v3/calendars/id/events/a'])
})

Deno.test('plan and deadline are independent even on the same day and gate inbound moves', () => {
  const both = { ...task, due: task.planned, version: 3 }
  const moved = (field: 'plan_calendar' | 'due_calendar') => ({
    ...projectTasks([both], prefs, field, site).get(task.id)!, id: 'existing', etag: 'v',
    start: { date: '2027-03-30' }, end: { date: '2027-03-31' },
  })
  const calendars = { plan_calendar: [moved('plan_calendar')], due_calendar: [moved('due_calendar')] }
  for (const selected of [false, true]) for (const dueSelected of [false, true]) {
    const current = [{ ...both, selected, dueSelected }]
    assert.equal(projectTasks(current, prefs, 'plan_calendar', site).has(task.id), selected)
    assert.equal(projectTasks(current, prefs, 'due_calendar', site).has(task.id), dueSelected)
    assert.equal(projectTasks(current, { ...prefs, deadlines: false }, 'due_calendar', site).size, 0)
    assert.equal(projectTasks(current, { ...prefs, plans: false }, 'plan_calendar', site).size, 0)
    const changes = edits(current, prefs, calendars)
    assert.equal(changes.length, selected || dueSelected ? 1 : 0)
    assert.equal(changes[0]?.planned, selected ? '2027-03-30' : undefined)
    assert.equal(changes[0]?.due, dueSelected ? '2027-03-30' : undefined)
  }
})
