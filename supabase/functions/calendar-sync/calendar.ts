export type CalendarTask = { id: string; title: string; planned: string | null; due: string | null }
export type Preferences = { plans: boolean; deadlines: boolean; categories: string[] | null }
export const calendarNames = { plan_calendar: 'Trenio', due_calendar: 'Trenio – Rokovi' }
export type Calendar = keyof typeof calendarNames
type Event = {
  id: string
  etag: string
  summary?: string
  description?: string
  start?: { date?: string }
  end?: { date?: string }
  transparency?: string
  reminders?: { useDefault: boolean; overrides?: unknown[] }
  extendedProperties?: { private?: Record<string, string> }
  attendees?: unknown[]
  recurrence?: string[]
}

export function projectTasks(tasks: CalendarTask[], settings: Preferences, calendar: Calendar, site: string) {
  const events = new Map<string, ReturnType<typeof allDay>>()
  for (const task of tasks) {
    if (calendar === 'due_calendar') {
      if (settings.deadlines && task.due) events.set(task.id, allDay(task, task.due, true, site))
    } else if (settings.plans && task.planned && (!settings.deadlines || task.planned !== task.due)) {
      events.set(task.id, allDay(task, task.planned, false, site))
    }
  }
  return events
}

function allDay(task: CalendarTask, date: string, due: boolean, site: string) {
  // Google uses an exclusive end date. Do date arithmetic without local DST shifts.
  const next = new Date(date + 'T12:00:00Z')
  next.setUTCDate(next.getUTCDate() + 1)
  return {
    summary: (due ? 'ROK – ' : '') + task.title,
    description: site + '/#task=' + task.id,
    start: { date }, end: { date: next.toISOString().slice(0, 10) },
    transparency: 'transparent', reminders: { useDefault: false },
    extendedProperties: { private: { source: 'trenio-v1', task: task.id } },
  }
}

export class GoogleError extends Error {
  constructor(public status: number) { super('Calendar request failed') }
}

export function googleCalendar(token: string, request = fetch) {
  async function call(path: string, method = 'GET', body?: unknown, etag?: string) {
    const response = await request('https://www.googleapis.com/calendar/v3/calendars' + path, {
      method, signal: AbortSignal.timeout(10000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...(etag ? { 'If-Match': etag } : {}) },
      body: JSON.stringify(body),
    })
    if (!response.ok) throw new GoogleError(response.status)
    if (response.status !== 204) return await response.json()
  }

  return {
    async create(calendar: Calendar) {
      const result = await call('', 'POST', { summary: calendarNames[calendar], timeZone: 'Europe/Zagreb' })
      if (!result?.id) throw new Error('Missing calendar')
      return result.id as string
    },
    async reconcile(id: string, desired: ReturnType<typeof projectTasks>, budget: { left: number; until: number }) {
      const path = '/' + encodeURIComponent(id) + '/events'
      const query = new URLSearchParams({ privateExtendedProperty: 'source=trenio-v1', maxResults: '2500' })
      const existing: Event[] = []
      do {
        const page = await call(path + '?' + query)
        existing.push(...(page.items ?? []))
        if (!page.nextPageToken) break
        query.set('pageToken', page.nextPageToken)
      } while (Date.now() < budget.until)
      // Never write on a partial listing. Only touch our own simple events.
      if (Date.now() >= budget.until) return false
      const pending = new Map(desired)
      for (const event of existing) {
        const tags = event.extendedProperties?.private
        if (tags?.source !== 'trenio-v1' || !tags.task || !event.id || !event.etag) continue
        if (event.attendees?.length || event.recurrence?.length) throw new Error('Unexpected shared or recurring event')
        const wanted = pending.get(tags.task)
        pending.delete(tags.task)
        if (wanted && event.summary === wanted.summary && event.description === wanted.description &&
          event.start?.date === wanted.start.date && event.end?.date === wanted.end.date &&
          event.transparency === wanted.transparency && event.reminders?.useDefault === false && !event.reminders.overrides?.length) continue
        if (budget.left-- <= 0 || Date.now() >= budget.until) return false
        await call(path + '/' + encodeURIComponent(event.id), wanted ? 'PUT' : 'DELETE', wanted, event.etag)
      }
      for (const wanted of pending.values()) {
        if (budget.left-- <= 0 || Date.now() >= budget.until) return false
        await call(path, 'POST', wanted)
      }
      return true
    },
  }
}
