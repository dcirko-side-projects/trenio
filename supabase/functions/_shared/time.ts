const zagrebClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Zagreb', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function reminderInput(instant: string | null | undefined): string {
  return instant ? zagrebClock.format(new Date(instant)).replace(' ', 'T') : ''
}

export function reminderInstant(input: string): string | null {
  if (!input) return null
  const wallTime = Date.parse(`${input}Z`)
  if (!Number.isFinite(wallTime)) throw new Error('Odaberi valjan datum i vrijeme podsjetnika.')
  // In the autumn overlap use the first occurrence.
  for (const offset of [2, 1]) {
    const instant = new Date(wallTime - offset * 3_600_000).toISOString()
    if (reminderInput(instant) === input) return instant
  }
  throw new Error('To vrijeme ne postoji pri promjeni sata u Zagrebu. Odaberi drugo vrijeme.')
}


export function interval(day: string, time: string, minutes: number) {
  // A repeated/deferred occurrence may fall in the missing spring hour.
  let start: string
  try { start = reminderInstant(day + 'T' + time)! }
  catch {
    if (!time.startsWith('02:')) throw new Error('Invalid local time')
    start = reminderInstant(day + 'T03:' + time.slice(3))!
  }
  return { start, end: new Date(Date.parse(start) + minutes * 60000).toISOString() }
}

export function validTiming(time: unknown, minutes: unknown) {
  return typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
    typeof minutes === 'number' && Number.isInteger(minutes) && minutes > 0 && minutes <= 1440
}
