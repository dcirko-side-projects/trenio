import { supabase } from './data'

export type CalendarChoice = { id: string; version: number; selected: boolean; dueSelected: boolean }
export type CalendarSettings = { selection?: CalendarChoice[]; plans: boolean; deadlines: boolean; categories: string[] | null; writeback?: boolean; dot?: boolean; externalIds?: string[] }
export type CalendarStatus = { state: 'off' } | CalendarSettings & {
  state: 'confirm' | 'on'; approval: string | null; email: string
  selectionReady?: boolean; externalRead?: boolean; blocked?: number
  synced: string | null; waiting: boolean; busy: boolean; failure: 'retry' | 'reauthorize' | 'partial' | 'availability' | null
}
export type CalendarAction = 'status' | 'sync' | 'disconnect' | 'authorizeRead' | 'connect' | 'save'

export async function calendarAction(action: CalendarAction, settings?: CalendarSettings, approval?: string | null): Promise<CalendarStatus> {
  const { data, error } = await supabase!.functions.invoke('calendar-sync', { body: { action, ...settings, approval } })
  if (!error && (action === 'connect' || action === 'authorizeRead') && typeof data?.url === 'string') {
    const url = new URL(data.url)
    if (url.origin === 'https://accounts.google.com' && url.pathname === '/o/oauth2/v2/auth') {
      location.assign(url.href)
      return { state: 'off' }
    }
  }
  if (error || !['off', 'on', 'confirm'].includes(data?.state)) throw new Error('Sinkronizacija nije potvrđena. Provjeri vezu ili otvori postavke kalendara.')
  return data
}

export type Agenda = {
  unavailable?: boolean
  events: { id: string; title: string; start: string; end: string }[]
  reports: { title: string; text: string }[]
}

export async function calendarAgenda(): Promise<Agenda> {
  const { data, error } = await supabase!.functions.invoke('calendar-sync', { body: { action: 'agenda' } })
  if (error || !Array.isArray(data?.events) || !Array.isArray(data?.reports)) throw new Error('Agenda unavailable')
  return data
}

export async function calendarSources(): Promise<{ id: string; summary: string }[]> {
  const { data, error } = await supabase!.functions.invoke('calendar-sync', { body: { action: 'sources' } })
  if (error || !Array.isArray(data?.sources)) throw new Error('Calendars unavailable')
  return data.sources
}
