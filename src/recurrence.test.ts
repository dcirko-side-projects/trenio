import { describe, expect, it } from 'vitest'
import { checklistItems, syncDemo } from './content'
import { createDemo, type Task } from './domain'
import { dayOfMonth, nextDates, recurrenceError } from './recurrence'

function monthly(plannedDate: string | null, dueDate: string | null): Task {
  return { ...createDemo('2027-01-01').tasks[0], plannedDate, dueDate, pinned: true,
    recurrence: { frequency: 'monthly', plannedDay: dayOfMonth(plannedDate), dueDay: dayOfMonth(dueDate) } }
}

describe('ponavljajući zadaci', () => {
  it('pomiče oba dana za jedan interval čak i nakon zakašnjelog dovršavanja', () => {
    const task = monthly('2027-01-01', '2027-01-10')
    const result = syncDemo({ tasks: [task], categories: [], notes: [] }, 'task', { ...task, completedAt: '2027-03-15T12:00:00Z' })
    expect(result.tasks.find(row => !row.completedAt)).toMatchObject({ plannedDate: '2027-02-01', dueDate: '2027-02-10' })
    expect(nextDates(monthly('2026-12-28', '2027-01-05')))
      .toMatchObject({ plannedDate: '2027-01-28', dueDate: '2027-02-05' })
  })

  it('čuva izvorne dane nakon kraćeg mjeseca i podržava samo jedan datum', () => {
    const task = monthly('2028-01-30', '2028-01-31')
    const feb = nextDates(task)
    expect(feb).toMatchObject({ plannedDate: '2028-02-29', dueDate: '2028-02-29' })
    expect(nextDates({ ...task, ...feb })).toMatchObject({ plannedDate: '2028-03-30', dueDate: '2028-03-31' })
    expect(nextDates(monthly(null, '2027-01-31'))).toMatchObject({ plannedDate: null, dueDate: '2027-02-28' })
    expect(nextDates(monthly('2027-12-25', null))).toMatchObject({ plannedDate: '2028-01-25', dueDate: null })
  })

  it('pomiče dane i tjedne preko promjene sata i granice godine', () => {
    const task = monthly('2027-03-27', '2027-03-28')
    task.recurrence!.frequency = 'daily'
    const next = nextDates(task)
    expect(next).toMatchObject({ plannedDate: '2027-03-28', dueDate: '2027-03-29' })
    expect(nextDates({ ...task, ...next })).toMatchObject({ plannedDate: '2027-03-29', dueDate: '2027-03-30' })
    const weekly = monthly('2026-12-29', null)
    weekly.recurrence!.frequency = 'weekly'
    expect(nextDates(weekly)).toMatchObject({ plannedDate: '2027-01-05', dueDate: null })
  })

  it('vraća 29. veljače u sljedećoj prijestupnoj godini', () => {
    const task = monthly(null, '2028-02-29')
    task.recurrence!.frequency = 'yearly'
    for (const year of [2029, 2030, 2031, 2032]) {
      Object.assign(task, nextDates(task))
      expect(task.dueDate).toBe(`${year}-02-${year === 2032 ? 29 : 28}`)
    }
  })

  it('odbija nevaljani raspon samo ako je uključeno ponavljanje', () => {
    expect(recurrenceError(monthly(null, null))).toBeTruthy()
    const reversed = monthly('2027-01-12', '2027-01-10')
    expect(recurrenceError(reversed)).toBeTruthy()
    expect(recurrenceError({ ...reversed, recurrence: null })).toBeNull()
  })

  it('prenosi pravilo, ali ne i vezu ili ručni podsjetnik, pri dovršavanju checkboxom', () => {
    const data = createDemo('2099-01-01')
    data.tasks = [{ ...monthly('2099-01-01', '2099-01-10'), remindAt: '2099-01-09T08:00:00Z' }]
    const note = structuredClone(data.notes[0])
    checklistItems(note.body)[0].node.attrs = { taskId: data.tasks[0].id, checked: true }
    const result = syncDemo(data, 'note', note)
    const active = result.tasks.find(task => !task.completedAt)!
    const archived = result.tasks.find(task => task.completedAt)!
    expect(active).toMatchObject({ plannedDate: '2099-02-01', dueDate: '2099-02-10', version: 1,
      recurrence: data.tasks[0].recurrence, categoryId: 'work', pinned: true, remindAt: null })
    expect(active.id).not.toBe(archived.id)
    expect(archived.recurrence).toBeNull()
    expect(checklistItems(result.notes[0].body)[0].node.attrs?.taskId).toBe(archived.id)
    const restored = syncDemo(result, 'task', { ...archived, completedAt: null })
    expect(syncDemo(restored, 'task', archived).tasks).toHaveLength(2)
  })
})
