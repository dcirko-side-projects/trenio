export { reminderInput, reminderInstant } from '../supabase/functions/_shared/time.ts'

export function validTaskId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
}
