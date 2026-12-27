import { useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { calendarAgenda, type Agenda } from './calendar'
import { addCalendarDays, formatDay } from './domain'

export function useAgenda(enabled: boolean, owner: string | undefined, today: string, snapshot: object) {
  const [agenda, setAgenda] = useState<Agenda & { owner: string }>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    if (enabled && owner) {
      void calendarAgenda().then(data => {
        if (active) { setAgenda({ ...data, owner }); setFailed(false) }
      }).catch(() => { if (active) setFailed(true) })
    } else {
      void Promise.resolve().then(() => { if (active) { setAgenda(undefined); setFailed(false) } })
    }
    return () => { active = false }
  }, [enabled, owner, today, snapshot, attempt])
  return { agenda: enabled && owner === agenda?.owner && !failed ? agenda : undefined, failed: enabled && (failed || !!agenda?.unavailable), retry: () => setAttempt(n => n + 1) }
}

export function visibleEvents(agenda: Agenda | undefined, from: string, until: string) {
  const end = addCalendarDays(until, 1)
  return agenda?.events.filter(e => e.start < end && (e.end.length === 10 ? e.end > from : e.end > from + 'T00:00')) ?? []
}

export function AgendaList({ events, reports }: Agenda) {
  if (!events.length && !reports.length) return null
  return <section className="agenda" aria-label="Kalendar i pregledi">
    {reports.map(report => <details key={report.title}>
      <summary>{report.title}</summary>
      <p>{report.text}</p>
    </details>)}
    {events.length > 0 && <h2><CalendarDays size={18} />Događaji iz kalendara</h2>}
    {events.map(event => {
      const first = event.start.slice(0, 10)
      const last = event.end.length === 10 ? addCalendarDays(event.end, -1) : event.end.slice(0, 10)
      return <div key={event.id}>
        <small>{formatDay(first)} {event.start.slice(11)}{first !== last && ' – ' + formatDay(last)}
          {event.end.length > 10 ? (first === last ? '–' : ' ') + event.end.slice(11) : ' · Cijeli dan'}</small>
        <span>{event.title}</span>
      </div>
    })}
  </section>
}
