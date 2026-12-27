import { interval, reminderInput } from '../_shared/time.ts'

export type CalendarTask = {
  selected: boolean; dueSelected: boolean; id: string; title: string; planned: string | null; due: string | null
  version?: number; startTime?: string | null; durationMinutes?: number | null
}
export type Preferences = { plans: boolean; deadlines: boolean; categories: string[] | null; writeback?: boolean; dot?: boolean }
export const calendarNames = { plan_calendar: 'Trenio', due_calendar: 'Trenio – Rokovi' }
export type Calendar = keyof typeof calendarNames
type Point = { date?: string; dateTime?: string; timeZone?: string }
export type Event = {
  id: string
  etag: string
  colorId?: string
  summary?: string
  description?: string
  start?: Point
  end?: Point
  transparency?: string
  reminders?: { useDefault: boolean; overrides?: unknown[] }
  extendedProperties?: { private?: Record<string, string> }
  attendees?: unknown[]
  recurrence?: string[]
  recurringEventId?: string
  status?: string
  iCalUID?: string
  creator?: { self?: boolean; email?: string }
}
export type Projection = Map<string, Pick<Event, 'colorId'> & Required<Pick<Event, 'summary' | 'description' | 'start' | 'end' | 'transparency' | 'reminders' | 'extendedProperties'>>>
export type Budget = { left: number; until: number }

export function plus(day: string, days: number) {
  const next = new Date(day + 'T12:00:00Z')
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

function timing(day: string, time?: string | null, minutes?: number | null) {
  if (!time || !minutes) return { start: { date: day }, end: { date: plus(day, 1) }, transparency: 'transparent' }
  const span = interval(day, time, minutes)
  const point = (dateTime: string) => ({ dateTime, timeZone: 'Europe/Zagreb' })
  return { start: point(span.start), end: point(span.end), transparency: 'opaque' }
}

export function projectTasks(tasks: CalendarTask[], settings: Preferences, calendar: Calendar, site: string) {
  const events: Projection = new Map()
  const due = calendar === 'due_calendar'
  for (const task of tasks) {
    if (due ? !settings.deadlines || task.dueSelected !== true : !settings.plans || task.selected !== true) continue
    const day = due ? task.due : task.planned
    if (!day) continue
    events.set(task.id, {
      colorId: due ? '11' : '9',
      summary: (due ? 'ROK – ' : '') + task.title, description: site + '/#task=' + task.id,
      ...timing(day, due ? null : task.startTime, task.durationMinutes),
      reminders: { useDefault: false },
      extendedProperties: { private: { source: 'trenio-v1', task: task.id, version: String(task.version ?? 0) } },
    })
  }
  return events
}

export function summaries(tasks: CalendarTask[], settings: Preferences, today: string) {
  const monday = plus(today, -((new Date(today).getUTCDay() + 6) % 7))
  const reports: Projection = new Map()
  for (const weekly of [false, true]) {
    const days = weekly ? 7 : 1
    const base = weekly ? monday : today
    for (const day of [base, plus(base, days)]) {
      const limit = plus(day, days)
      const labels: string[] = []
      for (const task of tasks) {
        if (settings.plans && task.planned && task.planned >= day && task.planned < limit &&
          (task.startTime || !settings.deadlines || task.planned !== task.due)) {
          labels.push(task.planned + ' ' + (task.startTime ?? 'Plan') + ' · ' + task.title)
        }
        if (settings.deadlines && task.due && task.due >= day && task.due < limit) labels.push(task.due + ' Rok · ' + task.title)
      }
      const key = (weekly ? 'week-' : 'day-') + day
      reports.set(key, {
        ...timing(day, '08:00', 5), transparency: 'transparent',
        summary: (weekly ? 'Tjedni pregled' : 'Dnevni pregled') + ' · ' + labels.length,
        description: labels.sort().join('\n').slice(0, 7000) || 'Nema planova ni rokova.',
        reminders: { useDefault: false }, extendedProperties: { private: { source: 'trenio-v1', task: key } },
      })
    }
  }
  return reports
}

export function simple(event: Event) {
  return !!event.id && !!event.etag && !event.attendees?.length && !event.recurrence?.length &&
    !event.recurringEventId && event.status !== 'cancelled'
}

export function samePoint(a?: Point, b?: Point) {
  if (a?.dateTime && b?.dateTime) return Date.parse(a.dateTime) === Date.parse(b.dateTime)
  return !!a?.date && a.date === b?.date
}

export class GoogleError extends Error {
  constructor(public status: number) { super('Calendar request failed') }
}

export type Source = { id: string; summary: string; accessRole: string }
export type Appointment = { id: string; title: string; start: string; end: string; busy: boolean; calendar: string }
function local(point?: Point) {
  return point?.date ?? (point?.dateTime ? reminderInput(point.dateTime) : '')
}

export function googleCalendar(token: string, request = fetch) {
  async function call(path: string, method = 'GET', body?: unknown, etag?: string) {
    const response = await request('https://www.googleapis.com/calendar/v3' + path, {
      method, signal: AbortSignal.timeout(10000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...(etag ? { 'If-Match': etag } : {}) },
      body: JSON.stringify(body),
    })
    if (!response.ok) throw new GoogleError(response.status)
    if (response.status !== 204) return await response.json()
  }
  const path = (id: string) => '/calendars/' + encodeURIComponent(id) + '/events'
  async function list<T>(url: string, params: Record<string, string>, until: number) {
    const query = new URLSearchParams(params)
    const result: T[] = []
    while (Date.now() < until) {
      const page = await call(url + '?' + query)
      result.push(...(page.items ?? []))
      if (!page.nextPageToken) return result
      query.set('pageToken', page.nextPageToken)
    }
    throw new Error('Incomplete listing')
  }
  const events = (id: string, until: number, all = false) => list<Event>(path(id),
    { maxResults: '2500', ...(!all && { privateExtendedProperty: 'source=trenio-v1' }) }, until)
  return {
    events,
    async sources(exclude: (string | null)[]) {
      const items = await list<Source>('/users/me/calendarList', {
        fields: 'items(id,summary,accessRole),nextPageToken', minAccessRole: 'reader',
      }, Date.now() + 20000)
      return items.filter(s => !exclude.includes(s.id)).map(({ id, summary }) => ({ id, summary }))
    },
    async agenda(ids: string[], today: string, until: number) {
      const appointments = new Map<string, Appointment>()
      for (const id of ids) {
        const items = await list<Event>(path(id), {
          singleEvents: 'true', timeZone: 'Europe/Zagreb', maxResults: '2500',
          timeMin: interval(today, '00:00', 1).start, timeMax: interval(plus(today, 31), '00:00', 1).start,
          fields: 'items(id,iCalUID,summary,start,end,status,transparency,extendedProperties/private),nextPageToken',
        }, until)
        for (const item of items) {
          if (item.status === 'cancelled' || item.extendedProperties?.private?.source === 'trenio-v1') continue
          const start = local(item.start), end = local(item.end)
          if (!start || !end) continue
          const key = (item.iCalUID || id + '/' + item.id) + '/' + start
          appointments.set(key, { id: key, calendar: id, title: item.summary || 'Zauzeto', start, end,
            busy: item.transparency !== 'transparent' || !!appointments.get(key)?.busy })
        }
      }
      return [...appointments.values()].sort((a,b) => a.start.localeCompare(b.start))
    },
    async create(calendar: Calendar) {
      const result = await call('/calendars', 'POST', { summary: calendarNames[calendar], timeZone: 'Europe/Zagreb' })
      if (!result?.id) throw new Error('Missing calendar')
      return result.id as string
    },
    async reconcile(id: string, desired: Projection, budget: Budget, snapshot?: Event[]) {
      const existing = snapshot ?? await events(id, budget.until)
      if (Date.now() >= budget.until) return false
      const pending = new Map(desired)
      for (const event of existing) {
        const tags = event.extendedProperties?.private
        if (tags?.source !== 'trenio-v1' || !tags.task || !event.id || !event.etag) continue
        if (!simple(event)) throw new Error('Unexpected shared or recurring event')
        const wanted = pending.get(tags.task)
        pending.delete(tags.task)
        if (wanted && event.colorId === wanted.colorId && event.summary === wanted.summary && event.description === wanted.description &&
          tags.version === wanted.extendedProperties.private?.version &&
          samePoint(event.start, wanted.start) && samePoint(event.end, wanted.end) &&
          (event.transparency ?? 'opaque') === wanted.transparency && event.reminders?.useDefault === false && !event.reminders.overrides?.length) continue
        if (budget.left-- <= 0 || Date.now() >= budget.until) return false
        await call(path(id) + '/' + encodeURIComponent(event.id), wanted ? 'PUT' : 'DELETE', wanted, event.etag)
      }
      for (const wanted of pending.values()) {
        if (budget.left-- <= 0 || Date.now() >= budget.until) return false
        await call(path(id), 'POST', wanted)
      }
      return true
    },
  }
}
