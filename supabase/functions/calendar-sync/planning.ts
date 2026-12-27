import { interval, reminderInput, validTiming } from '../_shared/time.ts'
import { plus, projectTasks, samePoint, simple, type Appointment, type CalendarTask, type Event, type Preferences } from './calendar.ts'

export type Change = Partial<CalendarTask> & { event?: string; etag?: string; defer?: boolean }
export type Calendars = { plan_calendar: Event[]; due_calendar: Event[] }

function schedule(event: Event) {
  const start = event.start, end = event.end
  if (start?.date && end?.date === plus(start.date, 1)) return { planned: start.date, startTime: null, durationMinutes: null }
  if (!start?.dateTime || !end?.dateTime) return
  const local = reminderInput(start.dateTime)
  const planned = local.slice(0, 10), startTime = local.slice(11)
  const durationMinutes = (Date.parse(end.dateTime) - Date.parse(start.dateTime)) / 60000
  if (!validTiming(startTime, durationMinutes) ||
    Date.parse(interval(planned, startTime, durationMinutes).start) !== Date.parse(start.dateTime)) return
  return { planned, startTime, durationMinutes }
}

// Use the very same Google snapshots (and ETags) for the read and write pass.
export function edits(tasks: CalendarTask[], settings: Preferences, calendars: Calendars) {
  const changes = new Map<string, Change>()
  for (const field of ['plan_calendar', 'due_calendar'] as const) {
    const expected = projectTasks(tasks, settings, field, '')
    for (const event of calendars[field]) {
      const tags = event.extendedProperties?.private
      if (tags?.source !== 'trenio-v1' || !simple(event)) continue
      const wanted = expected.get(tags.task)
      if (!wanted || !tags.version || tags.version !== wanted.extendedProperties.private?.version) continue
      expected.delete(tags.task)
      const change: Change = {}
      if (!samePoint(event.start, wanted.start) || !samePoint(event.end, wanted.end)) {
        const moved = schedule(event)
        if (moved && field === 'plan_calendar') Object.assign(change, moved)
        if (moved && field === 'due_calendar' && !moved.startTime) change.due = moved.planned
      }
      const title = event.summary?.trim()
      if (field === 'plan_calendar' && settings.dot && title && title !== wanted.summary) {
        if (/^Odgodi:/i.test(title) && change.planned) change.defer = true
        else if (title.length <= 300) change.title = title
      }
      if (Object.keys(change).length) changes.set(tags.task, {
        id: tags.task, version: Number(tags.version), ...changes.get(tags.task), ...change,
      })
    }
  }
  return [...changes.values()]
}

type Block = Pick<Appointment, 'start' | 'end'>
function block(day: string, time: string, minutes: number) {
  const { start, end } = interval(day, time, minutes)
  return { start: reminderInput(start), end: reminderInput(end) }
}
export function freeSlot(day: string, minutes: number, busy: Block[], now: string) {
  for (let n = 480; n + minutes <= 1200; n += 5) {
    const time = String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
    const slot = block(day, time, minutes)
    if (slot.start >= now && !busy.some(b => b.start < slot.end && b.end > slot.start)) return time
  }
}

export function requests(events: Event[], owner: string, now: string) {
  return events.flatMap(event => {
    if (!simple(event) || event.extendedProperties?.private?.source || event.creator?.email?.toLowerCase() !== owner.toLowerCase()) return []
    const match = /^(Trenio|Planiraj)(?: (\d{1,3}))?:\s*(.+)$/i.exec(event.summary ?? '')
    const title = match?.[3].trim()
    const time = schedule(event)
    if (!match || !title || title.length > 300 || !time || time.planned < now.slice(0, 10)) return []
    const auto = match[1].toLowerCase() === 'planiraj'
    if ((auto && time.startTime) || (!auto && match[2])) return []
    const minutes = auto ? Number(match[2] ?? 30) : null
    if (auto && (!minutes || minutes > 720)) return []
    return [{ event, title, time, minutes }]
  }).sort((a,b) => Number(!!a.minutes) - Number(!!b.minutes) || a.event.id.localeCompare(b.event.id))
}

// Adopt a command only if Google still has the exact version we previously read.
// Never convert a second time after losing the response to a database commit.
export function resumeCommands(events: Event[], receipts: { event_id: string; initial_etag: string; task_id: string }[]) {
  const known = new Map(receipts.map(r => [r.event_id, r]))
  for (const event of events) {
    const saved = known.get(event.id)
    if (!saved || event.extendedProperties?.private?.source) continue
    event.extendedProperties = { private: saved.initial_etag === event.etag
      ? { source: 'trenio-v1', task: saved.task_id }
      : { source: 'already-imported' } }
  }
}

export async function plan(
  commands: ReturnType<typeof requests>, tasks: CalendarTask[], external: Appointment[], events: Event[], now: string,
  apply: (change: Change) => Promise<string | null>,
) {
  const busy: Block[] = external.filter(a => a.busy)
  for (const task of tasks) {
    if (task.planned && task.startTime && task.durationMinutes) busy.push(block(task.planned, task.startTime, task.durationMinutes))
  }
  for (const event of events) {
    if (event.extendedProperties?.private?.source === 'trenio-v1' || event.transparency === 'transparent' ||
      commands.some(c => c.event === event)) continue
    const start = event.start?.date ?? reminderInput(event.start?.dateTime)
    const end = event.end?.date ?? reminderInput(event.end?.dateTime)
    if (start && end) busy.push({ start, end })
  }
  let blocked = 0
  for (const { event, title, time, minutes } of commands) {
    if (minutes) {
      const start = freeSlot(time.planned, minutes, busy, now)
      if (!start) { blocked++; continue }
      Object.assign(time, { startTime: start, durationMinutes: minutes })
    }
    const task = await apply({ event: event.id, etag: event.etag, title, ...time })
    if (!task) { blocked++; continue }
    if (time.startTime && time.durationMinutes) busy.push(block(time.planned, time.startTime, time.durationMinutes))
    // Convert this exact command in place. A durable receipt prevents duplicate inserts on retry.
    event.extendedProperties = { private: { source: 'trenio-v1', task } }
  }
  return blocked
}
