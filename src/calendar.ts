import { supabase } from './data'

export type CalendarSettings = { plans: boolean; deadlines: boolean; categories: string[] | null }
export type CalendarStatus = { state: 'off' } | CalendarSettings & {
  state: 'confirm' | 'on'; approval: string | null; email: string
  synced: string | null; waiting: boolean; busy: boolean; failure: 'retry' | 'reauthorize' | 'partial' | null
}
export type CalendarAction = 'status' | 'sync' | 'disconnect' | 'connect' | 'save'

export async function calendarAction(action: CalendarAction, settings?: CalendarSettings, approval?: string | null): Promise<CalendarStatus> {
  const { data, error } = await supabase!.functions.invoke('calendar-sync', { body: { action, ...settings, approval } })
  if (!error && action === 'connect' && typeof data?.url === 'string') {
    const url = new URL(data.url)
    if (url.origin === 'https://accounts.google.com' && url.pathname === '/o/oauth2/v2/auth') {
      location.assign(url.href)
      return { state: 'off' }
    }
  }
  if (error || !['off', 'on', 'confirm'].includes(data?.state)) throw new Error('Calendar unavailable')
  return data
}
