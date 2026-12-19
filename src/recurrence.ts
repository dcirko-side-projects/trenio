import type { Task } from './domain'
import { addCalendarDays } from './domain.ts'

export const frequencies = { daily: 'Svaki dan', weekly: 'Svaki tjedan', monthly: 'Svaki mjesec', yearly: 'Svake godine' }
type Frequency = keyof typeof frequencies

export function isFrequency(value: unknown): value is Frequency {
  return typeof value === 'string' && Object.hasOwn(frequencies, value)
}

export function dayOfMonth(date: string | null) {
  return date ? Number(date.slice(-2)) : null
}

function monthIndex(date: string) {
  const [year, month] = date.split('-').map(Number)
  return year * 12 + month - 1
}

// Keep the chosen day across short months, independently for each end of the range.
function shiftMonth(date: string | null, day: number | null, offset: number) {
  if (!date || !day) return null
  const index = monthIndex(date) + offset
  const year = Math.floor(index / 12)
  const month = index % 12 + 1
  const end = new Date(0)
  end.setUTCFullYear(year, month, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(Math.min(day, end.getUTCDate()))}`
}

export const weekdayLabels = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned']

export function weekday(day: string) {
  return new Date(day + 'T12:00:00Z').getUTCDay() || 7
}

export function recurrenceError({ recurrence, plannedDate, dueDate }: Task) {
  if (!recurrence) return null
  if (!plannedDate && !dueDate) return 'Za ponavljanje odaberi planirani datum ili krajnji rok.'
  const { plannedDay, dueDay, frequency, weekdays } = recurrence
  if (weekdays !== undefined && (frequency !== 'weekly' || !Array.isArray(weekdays) || !weekdays.length ||
    weekdays.some(day => !Number.isInteger(day) || day < 1 || day > 7) || new Set(weekdays).size !== weekdays.length)) {
    return 'Odaberi dane ponavljanja.'
  }
  if (plannedDate && dueDate && (plannedDate > dueDate ||
    (plannedDate === dueDate && plannedDay && dueDay && plannedDay > dueDay))) {
    return 'Za ponavljanje krajnji rok mora biti na planirani datum ili kasnije.'
  }
  for (const [date, day] of [[plannedDate, plannedDay], [dueDate, dueDay]] as const) {
    if (date === null && day === null) continue
    const calendar = frequency === 'monthly' || frequency === 'yearly'
    if (!date || !day || !Number.isInteger(day) || day < 1 || day > 31 ||
      (calendar ? shiftMonth(date, day, 0) !== date : dayOfMonth(date) !== day)) {
      return 'Provjeri datume ponavljanja.'
    }
  }
  return null
}

export function nextDates(task: Task) {
  const { recurrence } = task
  if (!recurrence || recurrenceError(task)) return null
  const { frequency, plannedDay, dueDay } = recurrence
  if (frequency === 'daily' || frequency === 'weekly') {
    const start = weekday((task.plannedDate ?? task.dueDate)!)
    const days = recurrence.weekdays
      ? Math.min(...recurrence.weekdays.map(day => (day - start + 7) % 7 || 7))
      : frequency === 'daily' ? 1 : 7
    const plannedDate = task.plannedDate && addCalendarDays(task.plannedDate, days)
    const dueDate = task.dueDate && addCalendarDays(task.dueDate, days)
    return { plannedDate, dueDate, recurrence: { ...recurrence, plannedDay: dayOfMonth(plannedDate), dueDay: dayOfMonth(dueDate) } }
  }
  const offset = frequency === 'monthly' ? 1 : 12
  return {
    plannedDate: shiftMonth(task.plannedDate, plannedDay, offset),
    dueDate: shiftMonth(task.dueDate, dueDay, offset),
    recurrence,
  }
}
