import { describe, expect, it } from 'vitest'
import { addCalendarDays, compareTodayTasks, createDemo, isTodayTask, planProgress, safeLink, taskGroup, todayInZagreb, upcomingDate } from './domain'

describe('kalendarski dan i Danas', () => {
  const today = '2026-10-25'
  const base = createDemo(today).tasks[0]
  it('uzima prvi budući datum, od sutra do uključivo posljednjeg dana razdoblja', () => {
    const until = addCalendarDays(today, 7)
    expect(until).toBe('2026-11-01')
    expect(addCalendarDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addCalendarDays('2026-12-17', 30)).toBe('2027-01-16')
    expect(upcomingDate(base, today, until)).toBeNull()
    expect(upcomingDate({ ...base, dueDate: until }, today, until)).toBe(until)
    expect(upcomingDate({ ...base, plannedDate: null, dueDate: '2026-10-26' }, today, until)).toBe('2026-10-26')
    expect(upcomingDate({ ...base, plannedDate: '2026-10-30', dueDate: until }, today, until)).toBe('2026-10-30')
    expect(upcomingDate({ ...base, plannedDate: '2026-11-02' }, today, until)).toBeNull()
    expect(upcomingDate({ ...base, dueDate: until, completedAt: '2026-10-25T10:00:00Z' }, today, until)).toBeNull()
  })
  it('sortira Danas prema roku, planiranom danu i naslovu', () => {
    const tasks = [
      { ...base, title: 'Danas' },
      { ...base, title: 'Ranije', plannedDate: '2026-10-23' },
      { ...base, title: 'Rok danas', dueDate: today },
      { ...base, title: 'B', dueDate: '2026-10-24' },
      { ...base, title: 'A', dueDate: '2026-10-24' },
      { ...base, title: 'Budući rok', dueDate: '2026-10-26' },
    ]
    expect(tasks.sort(compareTodayTasks).map(task => task.title))
      .toEqual(['A', 'B', 'Rok danas', 'Budući rok', 'Ranije', 'Danas'])
  })
  it('računa zagrebački dan preko UTC ponoći i promjene sata', () => {
    expect(todayInZagreb(new Date('2026-10-24T22:30:00Z'))).toBe(today)
    expect(todayInZagreb(new Date('2026-10-25T23:30:00Z'))).toBe('2026-10-26')
  })
  it('prikazuje ranije planirane zadatke bez mijenjanja datuma', () => {
    const task = { ...base, plannedDate: '2026-10-24' }
    expect(isTodayTask(task, today)).toBe(true)
    expect(taskGroup(task, today)).toBe('Ranije planirano')
    expect(task.plannedDate).toBe('2026-10-24')
  })
  it('istekli rok ima prednost pred budućim planiranim danom', () => {
    const task = { ...base, plannedDate: '2026-10-28', dueDate: '2026-10-24' }
    expect(isTodayTask(task, today)).toBe(true)
    expect(taskGroup(task, today)).toBe('Rok je prošao')
  })
  it('dovršeni, budući i nedatirani zadaci nisu u Danas', () => {
    expect(isTodayTask({ ...base, completedAt: '2026-10-25T12:00:00Z' }, today)).toBe(false)
    expect(isTodayTask({ ...base, plannedDate: '2026-10-26' }, today)).toBe(false)
    expect(isTodayTask({ ...base, plannedDate: null }, today)).toBe(false)
  })
})

describe('linkovi bilješki', () => {
  it('dopušta web i email, a odbija izvršivi sadržaj i relativne adrese', () => {
    expect(safeLink('https://example.com')).toBe(true)
    expect(safeLink('mailto:hello@example.com')).toBe(true)
    expect(safeLink('javascript:alert(1)')).toBe(false)
    expect(safeLink('data:text/html,test')).toBe(false)
    expect(safeLink('/relative')).toBe(false)
  })
})

describe('napredak plana', () => {
  it('ne izmišlja postotak za tekst bez koraka', () => {
    expect(planProgress({ type: 'doc', content: [{ type: 'paragraph' }] })).toBeNull()
  })
  it('broji samo checkbox korake, uključujući sve liste u dokumentu', () => {
    expect(planProgress({ type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Opis' }] },
      { type: 'taskList', content: [
        { type: 'taskItem', attrs: { checked: true } },
        { type: 'taskItem', attrs: { checked: false } },
        { type: 'taskItem', attrs: { checked: false } },
      ] },
    ] })).toEqual({ done: 1, total: 3, percent: 33 })
    expect(planProgress({ type: 'doc', content: [{ type: 'taskItem', attrs: { checked: true } }] })?.percent).toBe(100)
  })
})
