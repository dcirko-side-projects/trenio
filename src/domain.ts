import type { JSONContent } from '@tiptap/react'

export type Category = { id: string; name: string; parentId?: string | null; icon?: string; color?: string; sortOrder?: number; version?: number }
export type Task = {
  id: string
  title: string
  categoryId: string | null
  plannedDate: string | null
  calendarPlan?: boolean
  calendarDue?: boolean
  startTime?: string | null
  durationMinutes?: number | null
  dueDate: string | null
  deferredUntil?: string | null
  skippedAt?: string | null
  snoozeAt?: string | null
  recurrence?: { weekdays?: number[]; frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'; plannedDay: number | null; dueDay: number | null } | null
  remindAt?: string | null
  completedAt: string | null
  pinned: boolean
  version: number
}
// Older offline drafts and v9 backups held a single flag for both dates.
export function splitCalendarChoice<T extends Pick<Task, 'plannedDate' | 'deferredUntil' | 'dueDate'>>(task: T & { calendarSelected?: boolean }) {
  const { calendarSelected, ...rest } = task
  if (calendarSelected === undefined) return rest
  return { ...rest, calendarPlan: calendarSelected && !!(task.deferredUntil || task.plannedDate),
    calendarDue: calendarSelected && !!task.dueDate }
}

export type Note = {
  kind: 'note' | 'plan' | 'idea'
  id: string
  title: string
  categoryId: string | null
  body: JSONContent
  archivedAt: string | null
  pinned: boolean
  version: number
}
export type Data = { categories: Category[]; tasks: Task[]; notes: Note[] }
export type View = 'overview' | 'categories' | 'archive' | 'search'

export function planProgress(body: JSONContent): { done: number; total: number; percent: number } | null {
  let done = 0
  let total = 0
  const visit = (node: JSONContent) => {
    if (node.type === 'taskItem') { total++; if (node.attrs?.checked === true) done++ }
    node.content?.forEach(visit)
  }
  visit(body)
  return total ? { done, total, percent: Math.round(done / total * 100) } : null
}

export function todayInZagreb(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Zagreb', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => parts.find(part => part.type === type)!.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function archivedAt(task: Task) { return task.completedAt ?? task.skippedAt ?? null }
export function plannedFor(task: Task) { return task.deferredUntil ?? task.plannedDate }

export function isTodayTask(task: Task, today: string): boolean {
  const planned = plannedFor(task)
  return !archivedAt(task) && Boolean(
    (planned && planned <= today) || (task.dueDate && task.dueDate <= today),
  )
}

export function addCalendarDays(day: string, days: number) {
  const next = new Date(day + 'T12:00:00Z')
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

export function upcomingDate(task: Task, today: string, until: string): string | null {
  if (archivedAt(task)) return null
  const plannedDate = plannedFor(task)
  const { dueDate } = task
  const planned = plannedDate && plannedDate > today && plannedDate <= until ? plannedDate : null
  const due = dueDate && dueDate > today && dueDate <= until ? dueDate : null
  return planned && due ? (planned < due ? planned : due) : planned ?? due
}

export function taskGroup(task: Task, today: string): string {
  if (task.dueDate && task.dueDate < today) return 'Rok je prošao'
  if (task.dueDate === today) return 'Rok danas'
  const planned = plannedFor(task)
  if (planned && planned < today) return 'Ranije planirano'
  return 'Za danas'
}

export function formatDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return new Intl.DateTimeFormat('hr', { day: 'numeric', month: 'short' }).format(new Date(year, month - 1, date))
}

export function safeLink(url: string): boolean {
  try { return ['https:', 'http:', 'mailto:'].includes(new URL(url).protocol) } catch { return false }
}

export function createDemo(today: string): Data {
  return {
    categories: [
      { id: 'work', name: 'Posao' }, { id: 'learn', name: 'Programiranje' },
      { id: 'private', name: 'Privatno' },
    ],
    tasks: [
      { id: 'demo-1', title: 'Pripremiti se za novi tjedan', categoryId: 'work', plannedDate: today, dueDate: null, completedAt: null, pinned: false, version: 1 },
      { id: 'demo-2', title: 'Proći bilješke s predavanja', categoryId: 'learn', plannedDate: today, dueDate: today, completedAt: null, pinned: true, version: 1 },
      { id: 'demo-3', title: 'Dogovoriti termin treninga', categoryId: 'private', plannedDate: null, dueDate: null, completedAt: null, pinned: true, version: 1 },
    ],
    notes: [{ kind: 'note', id: 'demo-note', title: 'Prostor za sljedeću ideju', categoryId: 'learn', pinned: true, archivedAt: null, version: 1,
      body: { type: 'doc', content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Sve što želim sačuvati, na jednom mjestu.' }] },
        { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Isprobati pretvaranje retka u checklistu' }] }] }] },
      ] },
    }],
  }
}

export function compareTaskDueDates(a: Task, b: Task): number {
  if (a.dueDate === b.dueDate) return 0
  if (!a.dueDate) return 1
  if (!b.dueDate) return -1
  return a.dueDate.localeCompare(b.dueDate)
}

export function compareTodayTasks(a: Task, b: Task): number {
  const plannedOrder = !a.dueDate && !b.dueDate ? (plannedFor(a) ?? '').localeCompare(plannedFor(b) ?? '') : 0
  return compareTaskDueDates(a, b) || plannedOrder || a.title.localeCompare(b.title, 'hr') || a.id.localeCompare(b.id)
}
