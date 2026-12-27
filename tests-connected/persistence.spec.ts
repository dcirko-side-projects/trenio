import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { changeNode, checklistItems, contentText } from '../src/content'
import { todayInZagreb, addCalendarDays } from '../src/domain'
import type { Note } from '../src/domain'

type Row = { id: string; title: string; owner_id: string; planned_date: string | null; due_date: string | null; remind_at?: string | null; category_id: string | null; completed_at: string | null; pinned: boolean; version: number }
type NoteRow = { id: string; title: string; owner_id: string; category_id: string | null; body: unknown; archived_at: string | null; pinned: boolean; version: number }

// Synthetic identities and responses, intercepted locally. No real Supabase requests.
async function setupBackend(page: Page) {
  const state = { tasks: [] as Row[], notes: [] as NoteRow[], categories: [] as { id: string; name: string; parent_id?: string | null; icon?: string; color?: string; sort_order?: number; version?: number }[], rejectWrite: false, failReadAfterWrite: false, readFailure: false, writeGate: null as Promise<void> | null, pushEndpoint: null as string | null }
  const user = { id: '10000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'owner@example.invalid', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
  const expiry = Math.floor(Date.now() / 1000) + 3600
  const token = [
    Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
    Buffer.from(JSON.stringify({ sub: user.id, exp: expiry, role: user.role, aud: user.aud })).toString('base64url'),
    'test-signature',
  ].join('.')
  await page.route('http://127.0.0.1:54329/**', async route => {
    const request = route.request()
    const url = new URL(request.url())
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    const reply = (json: unknown, status = 200) => route.fulfill({ status, json, headers })
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    if (url.pathname === '/auth/v1/token') return reply({ access_token: token, refresh_token: 'synthetic-refresh', token_type: 'bearer', expires_in: 3600, expires_at: expiry, user })
    if (url.pathname === '/auth/v1/user') return reply(user)
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers })
    if (url.pathname === '/rest/v1/rpc/restore_empty_backup') {
      if (state.tasks.length || state.categories.length || state.notes.length) return reply({code:'P0002'},400)
      for (const task of request.postDataJSON().snapshot.tasks) state.tasks.push({ ...task, owner_id:user.id, planned_date:task.plannedDate, due_date:null, category_id:null, completed_at:null })
      return reply(null)
    }
    if (url.pathname === '/rest/v1/rpc/is_app_owner') return reply(true)
    if (url.pathname === '/rest/v1/rpc/task_push_device') {
      const { endpoint, device, disable } = request.postDataJSON()
      if (disable && state.pushEndpoint === endpoint) state.pushEndpoint = null
      else if (device) state.pushEndpoint = endpoint
      return reply(state.pushEndpoint === endpoint)
    }
    if (url.pathname === '/rest/v1/rpc/save_category') {
      if (state.writeGate) await state.writeGate
      if (state.rejectWrite) return reply({ code: '503' }, 503)
      const payload = request.postDataJSON()
      const index = state.categories.findIndex(row => row.id === payload.target_id)
      if (index >= 0 && (state.categories[index].version ?? 1) !== payload.expected_version) return reply({ code: '40001' }, 409)
      const row = { id: payload.target_id, name: payload.category_name, parent_id: payload.parent, icon: payload.category_icon, color: payload.category_color, sort_order: payload.target_position, version: payload.expected_version + 1 }
      if (index >= 0) state.categories[index] = row
      else state.categories.push(row)
      if (state.failReadAfterWrite) state.readFailure = true
      return reply(null)
    }
    if (url.pathname === '/rest/v1/rpc/create_linked_task') {
      if (state.writeGate) await state.writeGate
      if (state.rejectWrite) return reply({ code: '503', message: 'Synthetic link failure' }, 503)
      const payload = request.postDataJSON() as { note_id: string; expected_version: number; draft: Note; item_path: number[]; task_id: string }
      const index = state.notes.findIndex(row => row.id === payload.note_id && row.version === payload.expected_version)
      if (index < 0) return reply({ code: '40001', message: 'Stale source' }, 409)
      const step = checklistItems(payload.draft.body).find(step => step.path.join('.') === payload.item_path.join('.'))!
      const body = changeNode(payload.draft.body, payload.item_path, node => { node.attrs = { ...node.attrs, taskId: payload.task_id } })
      state.notes[index] = { ...state.notes[index], body, title: payload.draft.title, version: payload.expected_version + 1 }
      state.tasks.push({ id: payload.task_id, owner_id: user.id, category_id: payload.draft.categoryId, title: contentText(step.node), planned_date: null, due_date: null, completed_at: null, pinned: false, version: 1 })
      return reply(payload.task_id)
    }
    if (url.pathname === '/rest/v1/tasks') {
      if (request.method() === 'GET') {
        if (state.readFailure) return reply({ code: '42501', message: 'Synthetic read failure' }, 403)
        return reply(state.tasks)
      }
      if (state.rejectWrite) return reply({ code: 'unavailable', message: 'Synthetic write failure' }, 503)
      if (request.method() === 'POST') {
        const row = { ...request.postDataJSON(), version: 1 } as Row
        state.tasks.push(row)
        if (state.failReadAfterWrite) state.readFailure = true
        return reply({ id: row.id }, 201)
      }
      if (request.method() === 'PATCH') {
        const id = url.searchParams.get('id')?.replace('eq.', '')
        const version = Number(url.searchParams.get('version')?.replace('eq.', ''))
        const index = state.tasks.findIndex(task => task.id === id && task.version === version)
        if (index < 0) return reply(null)
        state.tasks[index] = { ...state.tasks[index], ...request.postDataJSON(), version: version + 1 }
        return reply({ id })
      }
    }
    if (url.pathname === '/rest/v1/notes') {
      if (request.method() === 'GET') return reply(state.notes)
      if (state.writeGate) await state.writeGate
      if (state.rejectWrite) return reply({ message: 'Synthetic write failure' }, 503)
      if (request.method() === 'POST') {
        const row = { ...request.postDataJSON(), version: 1 } as NoteRow
        state.notes.push(row)
        return reply({ id: row.id }, 201)
      }
      if (request.method() === 'PATCH') {
        const id = url.searchParams.get('id')?.replace('eq.', '')
        const version = Number(url.searchParams.get('version')?.replace('eq.', ''))
        const index = state.notes.findIndex(note => note.id === id && note.version === version)
        if (index < 0) return reply(null)
        state.notes[index] = { ...state.notes[index], ...request.postDataJSON(), version: version + 1 }
        return reply({ id })
      }
    }
    if (url.pathname === '/rest/v1/categories') {
      if (request.method() === 'GET') return reply(state.categories)
      if (request.method() === 'POST') {
        state.categories.push(request.postDataJSON())
        if (state.failReadAfterWrite) state.readFailure = true
        return reply(null, 201)
      }
    }
    if (url.pathname === '/functions/v1/calendar-sync' && request.postDataJSON().action === 'agenda') return reply({ events: [], reports: [] })
    throw new Error(`Unexpected backend request: ${request.method()} ${url.pathname}`)
  })
  await page.goto('/')
  await page.getByLabel('Email', { exact: true }).fill(user.email)
  await page.getByLabel('Lozinka', { exact: true }).fill('synthetic-test-password')
  await page.getByRole('button', { name: 'Prijavi se', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Tvoj prostor za danas.' })).toBeVisible()
  await expect(page.getByText('Učitavanje podataka…')).toHaveCount(0)
  return state
}

for (const width of [320, 390, 1366]) test('Samsung Kalendar · odabir, potvrda, greška i odspajanje ' + width, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 320 ? 740 : 844 })
  await setupBackend(page)
  let state = 'off'
  let fail = true
  await page.route('**/functions/v1/calendar-sync', async route => {
    const request = route.request()
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const body = request.postDataJSON()
    if (body.action === 'save') {
      expect(body).toMatchObject({ approval: 'pending', categories: ['none'], plans: true, deadlines: true })
      if (fail) { fail = false; return route.fulfill({ status: 503, headers, json: {} }) }
      state = 'on'
    }
    if (body.action === 'disconnect') state = 'off'
    return route.fulfill({ headers, json: { state, plans: true, deadlines: true, categories: state === 'on' ? ['none'] : null,
      email: 'test@example.invalid', approval: state === 'confirm' ? 'pending' : null, synced: state === 'on' ? '2026-12-24T11:00:00Z' : null } })
  })
  const menu = page.getByLabel('Više mogućnosti', { exact: true })
  const panel = page.getByRole('dialog', { name: 'Kalendar' })
  await menu.click()
  await page.getByRole('button', { name: 'Kalendar', exact: true }).click()
  await expect(panel.getByText('Poveži Google račun')).toBeVisible()
  await expect(panel.getByRole('heading', { name: 'Kalendar', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  state = 'confirm'
  await page.goto('/#calendar=confirm')
  await page.reload()
  await expect(panel.getByText('Potvrdi račun')).toBeVisible()
  await panel.getByLabel(/Sve kategorije/).uncheck()
  const save = panel.getByText('Pokreni sinkronizaciju')
  await expect(save).toBeDisabled()
  await panel.getByLabel('Bez kategorije').check()
  await save.click()
  await expect(panel.getByRole('alert')).toBeVisible()
  await expect(panel.getByLabel('Bez kategorije')).toBeChecked()
  await save.click()
  await expect(panel.getByText('Povezani račun')).toBeVisible()
  await expect(panel.getByText(/Google je primio/)).toBeVisible()
  await expect(panel.getByRole('alert')).toHaveCount(0)
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.screenshot({ path: '.local/calendar-' + width + '.png' })
  page.once('dialog', dialog => dialog.accept())
  await panel.getByText('Prekini vezu').click()
  await expect(panel.getByText('Poveži Google račun')).toBeVisible()
})

test('mjesečni zadatak čuva unos nakon greške i učitava pravilo nakon osvježavanja', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Mjesečni račun')
  await page.getByLabel('Planirano za').fill('2025-01-01')
  await page.getByLabel('Krajnji rok').fill('2025-01-31')
  const repeat = page.getByLabel('Ponavljanje', { exact: true })
  await repeat.selectOption('monthly')
  const save = page.getByRole('button', { name: 'Spremi', exact: true })
  state.rejectWrite = true
  await save.click()
  await expect(page.getByRole('alert')).toContainText('Spremanje nije uspjelo')
  await expect(repeat).toHaveValue('monthly')
  expect(state.tasks).toHaveLength(0)
  state.rejectWrite = false
  await save.click()
  await expect(page.getByText('Mjesečni račun')).toBeVisible()
  expect(state.tasks).toMatchObject([{ repeat_frequency: 'monthly', repeat_planned_day: 1, repeat_due_day: 31 }])
  await page.getByLabel('Više mogućnosti', { exact: true }).click()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Izvezi podatke' }).click()
  const download = await downloadEvent
  const payload = JSON.parse(await readFile((await download.path())!, 'utf8'))
  expect(payload.tasks[0].recurrence).toEqual({ frequency: 'monthly', plannedDay: 1, dueDay: 31 })
  await page.reload()
  await page.getByText('Mjesečni račun').click()
  await expect(repeat).toHaveValue('monthly')
  await repeat.selectOption('')
  await save.click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(state.tasks).toMatchObject([{ repeat_frequency: null, repeat_planned_day: null, repeat_due_day: null }])
})

test('push se uključuje jednom u postavkama, a zadatak se sprema samo s rokom', async ({ page }) => {
  const endpoint = 'https://fcm.googleapis.com/fcm/send/synthetic-subscription'
  await page.addInitScript(endpoint => {
    // A real browser keeps the subscription across page loads.
    const device = { endpoint, toJSON: () => ({ endpoint }), unsubscribe: async () => { localStorage.removeItem('test-subscription'); return true } }
    Object.defineProperty(Notification, 'permission', { get: () => 'granted' })
    PushManager.prototype.getSubscription = async () => localStorage.getItem('test-subscription') ? device as unknown as PushSubscription : null
    PushManager.prototype.subscribe = async () => {
      localStorage.setItem('test-subscription', 'yes')
      return device as unknown as PushSubscription
    }
  }, endpoint)
  const state = await setupBackend(page)
  const menu = page.getByLabel('Više mogućnosti')
  await menu.click()
  await page.getByRole('button', { name: 'Push obavijesti', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Push obavijesti' })).toBeFocused()
  await expect(page.getByText(/prvi dan nakon isteka/)).toBeVisible()
  await page.screenshot({ path: `.local/ui-review/push-settings-${page.viewportSize()?.width}.png` })
  const enable = page.getByRole('button', { name: 'Uključi push na ovom uređaju' })
  await expect(enable).toBeEnabled()
  expect(state.pushEndpoint).toBeNull()
  await enable.click()
  await expect(page.getByText('Push je uključen na ovom uređaju.', { exact: false })).toBeVisible()
  expect(state.pushEndpoint).toBe(endpoint)
  await page.getByRole('button', { name: 'Isključi push na ovom uređaju' }).click()
  await expect(enable).toBeEnabled()
  expect(state.pushEndpoint).toBeNull()
  await enable.click()
  await expect(page.getByRole('button', { name: 'Isključi push na ovom uređaju' })).toBeEnabled()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Pripremi dokumente')
  await page.getByLabel('Krajnji rok').fill('2099-01-10')
  await expect(enable).toHaveCount(0)
  const save = page.getByRole('button', { name: 'Spremi', exact: true })
  await save.click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(state.tasks[0].due_date).toBe('2099-01-10')
  expect(state.tasks[0].remind_at).toBeUndefined()
  expect(state.pushEndpoint).toBe(endpoint)
  await page.getByRole('button', { name: /^Pripremi dokumente/ }).click()
  await page.getByText('Dodatni podsjetnik', { exact: true }).click()
  const remindAt = page.getByLabel('Datum i vrijeme podsjetnika')
  await remindAt.fill('2020-01-10T09:30')
  await save.click()
  await expect(page.getByRole('alert')).toContainText('mora biti u budućnosti')
  await remindAt.fill('2099-01-10T09:30')
  await save.click()
  await expect.poll(() => state.tasks[0]?.remind_at).toBe('2099-01-10T08:30:00.000Z')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.goto('about:blank')
  await page.goto(`/#task=${state.tasks[0].id}`)
  await expect(page.getByLabel('Naziv zadatka')).toHaveValue('Pripremi dokumente')
  await expect(remindAt).toHaveValue('2099-01-10T09:30')
  await expect(page).toHaveURL('/')
  await page.screenshot({ path: '.local/ui-review/task-reminder-mobile.png' })
  await remindAt.fill('2099-01-10T10:00')
  await save.click()
  await expect.poll(() => state.tasks[0].remind_at).toBe('2099-01-10T09:00:00.000Z')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.evaluate(taskId => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'trenio-task-reminder', taskId } })), state.tasks[0].id)
  await expect(remindAt).toHaveValue('2099-01-10T10:00')
  await page.getByRole('button', { name: 'Ukloni podsjetnik' }).click()
  await save.click()
  await expect.poll(() => state.tasks[0].remind_at).toBeNull()
  await menu.click()
  await page.getByRole('button',{name:'Odjava'}).click()
  await expect(page.getByLabel('Email',{exact:true})).toBeVisible()
  expect(state.pushEndpoint).toBeNull()
})

test('spremljeni zadatak se ponovno učita, a zastarjela izmjena čuva unos', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Spremljeno u bazu')
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByText('Spremljeno u bazu', { exact: true })).toBeVisible()
  await page.reload()
  await page.getByText('Spremljeno u bazu', { exact: true }).click()
  state.tasks[0] = { ...state.tasks[0], title: 'Novija izmjena', version: 2 }
  await page.getByLabel('Naziv zadatka').fill('Moj nespremljeni unos')
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('promijenjena na drugom uređaju')
  await expect(page.getByLabel('Naziv zadatka')).toHaveValue('Moj nespremljeni unos')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('alert')).toContainText('promijenjena na drugom uređaju')
  await page.getByRole('button', { name: 'Prikaži spremljenu verziju' }).click()
  await expect(page.getByRole('dialog').getByText('Novija izmjena', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Spremi nacrt kao zasebnu kopiju' }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  expect(state.tasks.map(row => row.title)).toEqual(['Novija izmjena', 'Moj nespremljeni unos'])
})

test('uspješan zapis s greškom naknadnog dohvata zadržava upozorenje', async ({ page }) => {
  const state = await setupBackend(page)
  state.failReadAfterWrite = true
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Uspješno zapisano')
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('spremljena, ali prikaz nije osvježen')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(state.tasks).toHaveLength(1)
})

test('greška zapisa čuva tekst i omogućuje ponovni pokušaj', async ({ page }) => {
  const state = await setupBackend(page)
  state.rejectWrite = true
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Sačuvaj moj tekst')
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Spremanje nije uspjelo')
  await expect(page.getByLabel('Naziv zadatka')).toHaveValue('Sačuvaj moj tekst')
  state.rejectWrite = false
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByText('Sačuvaj moj tekst', { exact: true })).toBeVisible()
  expect(state.tasks).toHaveLength(1)
})

test('izvoz dohvaća svježe podatke i uključuje arhivu', async ({ page }) => {
  const state = await setupBackend(page)
  state.tasks.push({ id: '30000000-0000-4000-8000-000000000001', owner_id: '10000000-0000-4000-8000-000000000001', title: 'U međuvremenu dovršeno', planned_date: null, due_date: null, category_id: null, completed_at: '2026-10-26T12:00:00Z', pinned: false, version: 2 })
  await page.locator('summary[aria-label="Više mogućnosti"]').click()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Izvezi podatke', exact: true }).click()
  const download = await downloadEvent
  const payload = JSON.parse(await readFile((await download.path())!, 'utf8'))
  expect(payload.demo).toBe(false)
  expect(payload.tasks[0].title).toBe('U međuvremenu dovršeno')
  expect(payload.tasks[0].completedAt).toBe('2026-10-26T12:00:00Z')
})

test('neuspješan dohvat ne stvara praznu sigurnosnu kopiju', async ({ page }) => {
  const state = await setupBackend(page)
  state.readFailure = true
  let downloaded = false
  page.on('download', () => { downloaded = true })
  await page.locator('summary[aria-label="Više mogućnosti"]').click()
  await page.getByRole('button', { name: 'Izvezi podatke', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Podaci nisu učitani')
  expect(downloaded).toBe(false)
})

test('prekid veze u editoru prikazuje upozorenje i čuva unos do ponovnog pokušaja', async ({ page, context }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Zadatak', exact: true })
  await dialog.getByLabel('Naziv zadatka').fill('Unos tijekom prekida veze')
  await context.setOffline(true)
  await expect(dialog.getByRole('status')).toContainText('Nema internetske veze')
  // Route interception models a failed write; the offline event itself comes from the browser.
  state.rejectWrite = true
  await dialog.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(dialog.getByRole('alert')).toContainText('Spremanje nije uspjelo')
  await expect(dialog.getByLabel('Naziv zadatka')).toHaveValue('Unos tijekom prekida veze')
  expect(state.tasks).toHaveLength(0)
  state.rejectWrite = false
  await context.setOffline(false)
  await expect(dialog.getByText('Nema internetske veze', { exact: false })).toHaveCount(0)
  await expect(dialog.getByLabel('Naziv zadatka')).toHaveValue('Unos tijekom prekida veze')
  await dialog.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByText('Unos tijekom prekida veze', { exact: true })).toBeVisible()
  expect(state.tasks).toHaveLength(1)
})

test('bilješka se zaključava tijekom sporog spremanja i otključava nakon greške', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Nova bilješka', exact: true }).click()
  const body = page.getByRole('textbox', { name: 'Sadržaj bilješke' })
  await expect(body).toBeVisible()
  await expect(page.getByText('Bez nespremljenih promjena', { exact: true })).toBeVisible()
  await page.getByLabel('Naslov bilješke').fill('Spori zapis')
  await body.fill('Sačuvani tekst')
  let release!: () => void
  state.writeGate = new Promise<void>(resolve => { release = resolve })
  state.rejectWrite = true
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(body).toHaveAttribute('contenteditable', 'false')
  await expect(page.getByRole('button', { name: 'Spremanje…', exact: true })).toBeDisabled()
  const historyIndex = await page.evaluate(() => window.history.state.index)
  await page.goBack()
  await expect.poll(() => page.evaluate(() => window.history.state.index)).toBe(historyIndex)
  await expect(body).toContainText('Sačuvani tekst')
  release()
  await expect(page.getByRole('alert')).toContainText('Spremanje nije uspjelo')
  await expect(body).toHaveAttribute('contenteditable', 'true')
  await expect(body).toContainText('Sačuvani tekst')
  await body.fill('Ispravljeni tekst')
  state.rejectWrite = false
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(state.notes).toHaveLength(1)
  expect(JSON.stringify(state.notes[0].body)).toContain('Ispravljeni tekst')
})

test('sukob verzija bilješke čuva lokalni tekst i noviji zapis', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Nova bilješka', exact: true }).click()
  await page.getByLabel('Naslov bilješke').fill('Zajednička bilješka')
  await page.getByRole('textbox', { name: 'Sadržaj bilješke' }).fill('Početni tekst')
  await page.getByRole('checkbox', { name: 'Prikvači u Trenutno', exact: true }).check()
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Trenutno', exact: true }).click()
  await page.getByRole('button', { name: /Zajednička bilješka/ }).click()
  state.notes[0] = { ...state.notes[0], title: 'Novija bilješka', version: 2 }
  await page.getByRole('textbox', { name: 'Sadržaj bilješke' }).fill('Lokalni nespremljeni tekst')
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('promijenjena na drugom uređaju')
  await expect(page.getByRole('textbox', { name: 'Sadržaj bilješke' })).toContainText('Lokalni nespremljeni tekst')
  expect(state.notes[0].title).toBe('Novija bilješka')
  expect(state.notes[0].version).toBe(2)
})

test('spremljena kategorija s greškom dohvata ostavlja vidljivo upozorenje', async ({ page }) => {
  const state = await setupBackend(page)
  state.failReadAfterWrite = true
  await page.getByRole('navigation', { name: 'Mobilna navigacija' }).getByRole('button', { name: 'Kategorije', exact: true }).click()
  await page.getByRole('button', { name: 'Nova kategorija', exact: true }).click()
  await page.getByRole('dialog').getByLabel('Naziv', { exact: true }).fill('Spremljena kategorija')
  await page.getByRole('button', { name: 'Dodaj', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText('spremljena, ali prikaz nije osvježen')
  expect(state.categories).toHaveLength(1)
  state.readFailure = false
  await page.getByLabel('Više mogućnosti', { exact: true }).click()
  await page.getByRole('button', { name: 'Osvježi', exact: true }).click()
  await expect(page.getByRole('button', { name: /Spremljena kategorija/ })).toBeVisible()
  expect(state.categories).toHaveLength(1)
})

test('povratak u vidljivu aplikaciju dohvaća promjene i zadržava otvoreni unos', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Moj otvoreni unos')
  state.tasks.push({ id: '30000000-0000-4000-8000-000000000002', owner_id: '10000000-0000-4000-8000-000000000001', title: 'Promjena s drugog uređaja', planned_date: '2020-01-01', due_date: null, category_id: null, completed_at: null, pinned: false, version: 1 })
  const refreshed = page.waitForResponse(response => response.url().includes('/rest/v1/tasks') && response.request().method() === 'GET')
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await refreshed
  await expect(page.getByLabel('Naziv zadatka')).toHaveValue('Moj otvoreni unos')
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Zatvori uređivanje' }).click()
  await expect(page.getByText('Promjena s drugog uređaja', { exact: true })).toBeVisible()
})

test('plan se sprema kao plan, ponovno dohvaća i izvozi bez gubitka vrste', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Novi plan', exact: true }).click()
  await page.getByLabel('Naziv plana').fill('Trajni plan')
  await page.getByRole('textbox', { name: 'Sadržaj plana' }).fill('Opis bez koraka')
  await page.getByRole('checkbox', { name: 'Prikvači u Trenutno', exact: true }).check()
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(state.notes[0]).toHaveProperty('kind', 'plan')
  await page.reload()
  await expect(page.getByText('Učitavanje podataka…')).toHaveCount(0)
  await page.getByRole('button', { name: 'Trenutno', exact: true }).click()
  await page.getByRole('region', { name: 'Planovi', exact: true }).getByRole('button', { name: /Trajni plan/ }).click()
  await expect(page.getByRole('textbox', { name: 'Sadržaj plana' })).toContainText('Opis bez koraka')
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await page.getByRole('button', { name: 'Zatvori uređivanje' }).click()
  await page.getByLabel('Više mogućnosti', { exact: true }).click()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Izvezi podatke', exact: true }).click()
  const download = await downloadEvent
  const payload = JSON.parse(await readFile((await download.path())!, 'utf8'))
  expect(payload.formatVersion).toBe(10)
  expect(payload.notes[0].kind).toBe('plan')
})

test('spremljena ideja otvara odabranu kategoriju, a greška ne daje lažnu potvrdu', async ({ page }) => {
  const state = await setupBackend(page)
  state.categories.push({ id: '20000000-0000-4000-8000-000000000001', name: 'Moji projekti' })
  await page.reload()
  await page.getByRole('button', { name: 'Nova ideja', exact: true }).click()
  await page.getByLabel('Naziv ideje').fill('Ideja koju mogu pronaći')
  await page.getByLabel('Kategorija', { exact: true }).selectOption(state.categories[0].id)
  state.rejectWrite = true
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Spremanje nije uspjelo')
  await expect(page.getByRole('button', { name: /^Otvori kategoriju:/ })).toHaveCount(0)
  expect(state.notes).toHaveLength(0)
  state.rejectWrite = false
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Spremljeno u kategoriju „Moji projekti”.')
  await page.getByRole('button', { name: 'Otvori kategoriju: Moji projekti', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Moji projekti', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Ideje', exact: true }).getByRole('button', { name: /Ideja koju mogu pronaći/ })).toBeVisible()
  expect(state.notes).toHaveLength(1)
})

test('pretvorba ideje čuva isti zapis i nespremljeni opis, a greška omogućuje ponovni pokušaj', async ({ page }) => {
  const state = await setupBackend(page)
  state.categories.push({ id: '20000000-0000-4000-8000-000000000001', name: 'Ideje' })
  await page.reload()
  await page.getByRole('button', { name: 'Nova ideja', exact: true }).click()
  await page.getByLabel('Naziv ideje').fill('Trajna ideja')
  await page.getByLabel('Kategorija', { exact: true }).selectOption(state.categories[0].id)
  await page.getByRole('checkbox', { name: 'Prikvači u Trenutno', exact: true }).check()
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const original = structuredClone(state.notes[0])
  await page.getByRole('button', { name: 'Trenutno', exact: true }).click()
  await page.getByRole('region', { name: 'Ideje', exact: true }).getByRole('button', { name: /Trajna ideja/ }).click()
  await page.getByRole('textbox', { name: 'Sadržaj ideje' }).fill('Opis unesen prije pretvorbe')
  state.rejectWrite = true
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Pretvori u plan', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Spremanje nije uspjelo')
  expect(state.notes[0]).toEqual(original)
  await expect(page.getByRole('textbox', { name: 'Sadržaj ideje' })).toContainText('Opis unesen prije pretvorbe')
  state.rejectWrite = false
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Pretvori u plan', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(state.notes).toHaveLength(1)
  expect(state.notes[0]).toMatchObject({ ...original, kind: 'plan', version: 2, body: expect.any(Object) })
  expect(JSON.stringify(state.notes[0].body)).toContain('Opis unesen prije pretvorbe')
  await page.reload()
  await page.getByRole('button', { name: 'Trenutno', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Ideje', exact: true })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Planovi', exact: true }).getByRole('button', { name: /Trajna ideja/ })).toBeVisible()
})

test('zastarjela pretvorba ne prepisuje noviju ideju i čuva lokalni unos', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Nova ideja', exact: true }).click()
  await page.getByLabel('Naziv ideje').fill('Moja ideja')
  await page.getByRole('checkbox', { name: 'Prikvači u Trenutno', exact: true }).check()
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Trenutno', exact: true }).click()
  await page.getByRole('button', { name: /Moja ideja/ }).click()
  state.notes[0] = { ...state.notes[0], title: 'Novija ideja', version: 2 }
  const newer = structuredClone(state.notes[0])
  await page.getByRole('textbox', { name: 'Sadržaj ideje' }).fill('Lokalni opis')
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Pretvori u plan', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('promijenjena na drugom uređaju')
  await expect(page.getByRole('textbox', { name: 'Sadržaj ideje' })).toContainText('Lokalni opis')
  expect(state.notes[0]).toEqual(newer)
})

test('neuspješno povezivanje čuva unos i zaključava editor; ponovni pokušaj stvara jednu vezu', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('button', { name: 'Novi plan', exact: true }).click()
  await page.getByLabel('Naziv plana').fill('Plan s vezom')
  await page.getByRole('textbox', { name: 'Sadržaj plana' }).fill('Moj korak')
  await page.getByRole('button', { name: 'Pretvori redak u korak plana' }).click()
  await page.getByRole('checkbox', { name: 'Prikvači u Trenutno', exact: true }).check()
  await page.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Trenutno', exact: true }).click()
  await page.getByRole('button', { name: /Plan s vezom/ }).click()
  await page.getByLabel('Naziv plana').fill('Plan s lokalnom izmjenom')
  let release!: () => void
  state.writeGate = new Promise(resolve => { release = resolve })
  state.rejectWrite = true
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Stvori povezani zadatak', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Sadržaj plana' })).toHaveAttribute('contenteditable', 'false')
  release()
  await expect(page.getByRole('alert')).toContainText('Povezivanje nije uspjelo')
  await expect(page.getByLabel('Naziv plana')).toHaveValue('Plan s lokalnom izmjenom')
  expect(state.tasks).toHaveLength(0)
  state.rejectWrite = false
  state.writeGate = null
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Stvori povezani zadatak', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Otvori povezani zadatak', exact: true })).toBeVisible()
  expect(state.tasks).toHaveLength(1)
  expect(state.notes[0].title).toBe('Plan s lokalnom izmjenom')
  expect(state.notes[0].version).toBe(2)
  await page.reload()
  await page.getByRole('button', { name: 'Trenutno', exact: true }).click()
  await page.getByRole('button', { name: /Plan s lokalnom izmjenom/ }).click()
  await expect(page.getByRole('button', { name: 'Otvori povezani zadatak', exact: true })).toBeVisible()
})


test('kategorija čuva ikonu i boju nakon greške i učitavanja; sukob verzije čuva unos', async ({ page }) => {
  const state = await setupBackend(page)
  await page.getByRole('navigation', { name: 'Mobilna navigacija' }).getByRole('button', { name: 'Kategorije', exact: true }).click()
  await page.getByRole('button', { name: 'Nova kategorija', exact: true }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Naziv', { exact: true }).fill('Kategorija test')
  await form.locator('summary').click()
  await form.getByLabel('Pretraži ikone').fill('programiranje')
  await form.getByRole('button', { name: 'Ikona: Programiranje', exact: true }).click()
  await form.getByRole('button', { name: 'Boja: Ljubičasta', exact: true }).click()
  state.rejectWrite = true
  await form.getByRole('button', { name: 'Dodaj', exact: true }).click()
  await expect(form.getByRole('alert')).toContainText('Unos je sačuvan')
  await expect(form.getByLabel('Naziv', { exact: true })).toHaveValue('Kategorija test')
  await expect(form.locator('summary')).toContainText('Programiranje')
  expect(state.categories).toHaveLength(0)
  state.rejectWrite = false
  await form.getByRole('button', { name: 'Dodaj', exact: true }).click()
  await expect(form).not.toBeVisible()
  expect(state.categories[0]).toMatchObject({ icon: 'code', color: '#D5BBE9', parent_id: null })
  await page.reload()
  await page.getByRole('navigation', { name: 'Mobilna navigacija' }).getByRole('button', { name: 'Kategorije', exact: true }).click()
  await page.getByRole('button', { name: /^Kategorija test/ }).click()
  await page.getByRole('button', { name: 'Uredi kategoriju', exact: true }).click()
  await expect(form.locator('summary')).toContainText('Programiranje')
  await expect(form.getByRole('button', { name: 'Boja: Ljubičasta' })).toHaveAttribute('aria-pressed', 'true')
  state.categories[0].version = 2
  state.categories[0].name = 'Noviji naziv kategorije'
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.locator('h1')).toHaveText('Noviji naziv kategorije')
  await form.getByLabel('Naziv', { exact: true }).fill('Moj nespremljeni naziv')
  await form.getByRole('button', { name: 'Spremi', exact: true }).click()
  await expect(form.getByRole('alert')).toContainText('drugom uređaju')
  await expect(form.getByLabel('Naziv', { exact: true })).toHaveValue('Moj nespremljeni naziv')
  expect(state.categories[0].name).toBe('Noviji naziv kategorije')
})

test('lokalni nacrt ostaje nakon osvježavanja i čeka potvrdu spremanja', async ({page,context}) => {
  const state = await setupBackend(page)
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  await page.getByLabel('Više mogućnosti').click()
  await button('Podaci i kopije').click()
  await button('Uključi rad bez mreže').click()
  await expect(button('Isključi rad bez mreže')).toBeEnabled()
  await page.screenshot({path:'.local/ui-review/storage-mobile.png'})
  await page.keyboard.press('Escape')
  await context.setOffline(true)
  await button('Dodaj zadatak').click()
  await page.getByLabel('Naziv zadatka').fill('Nacrt bez mreže')
  await button('Na uređaj').click()
  await expect(button('Nacrt bez mreže')).toBeVisible()
  expect(state.tasks).toHaveLength(0)
  await context.setOffline(false)
  await page.reload()
  await button('Nacrt bez mreže').click()
  state.rejectWrite=true
  await button('Spremi').click()
  await expect(page.getByRole('alert')).toContainText('nije uspjelo')
  state.rejectWrite=false
  await button('Spremi').click()
  await expect(page.getByRole('region',{name:'Lokalni nacrti'})).toHaveCount(0)
  await expect(page.getByText('Nacrt bez mreže',{exact:true})).toBeVisible()
  expect(state.tasks).toHaveLength(1)
})

test('provjera i uvoz stare kopije samo u prazan prostor', async ({page})=>{
  const state = await setupBackend(page)
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  const open = async () => {
    await page.getByLabel('Više mogućnosti').click()
    await button('Podaci i kopije').click()
  }
  await open()
  const file = page.getByLabel('Odaberi JSON kopiju')
  await file.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')})
  await expect(page.getByRole('alert')).toContainText('nije valjana')
  const backup = {formatVersion:6,demo:false,exportedAt:'2026-12-19T10:00:00Z',categories:[],notes:[],tasks:[
    {id:'30000000-0000-4000-8000-000000000022',title:'Vraćeni zadatak',version:1,categoryId:null,plannedDate:'2020-12-01',dueDate:null,completedAt:null,pinned:false},
  ]}
  const choose = () => file.setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))})
  await choose()
  await expect(button('Vrati kopiju')).toBeEnabled()
  page.once('dialog',d=>d.accept())
  await button('Vrati kopiju').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Vraćeni zadatak',{exact:true})).toBeVisible()
  await open()
  await choose()
  await expect(button('Vrati kopiju')).toBeDisabled()
  expect(state.tasks).toHaveLength(1)
})

test('ponovni pokušaj iz popisa ponavlja radnju i odgoda obavijesti čuva ručni termin',async ({page})=>{
  const state = await setupBackend(page)
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  await button('Dodaj zadatak').click()
  await page.getByLabel('Naziv zadatka').fill('Termin')
  await page.getByText('Dodatni podsjetnik',{exact:true}).click()
  await page.getByLabel('Datum i vrijeme podsjetnika').fill('2099-12-12T10:00')
  await button('Spremi').click()
  state.rejectWrite = true
  page.once('dialog', dialog => dialog.accept())
  await button('Prikvači u Trenutno: Termin').click()
  await button('Pokušaj ponovno').waitFor()
  state.rejectWrite = false
  page.once('dialog', dialog => dialog.accept())
  await button('Pokušaj ponovno').click()
  await expect(button('Ukloni iz Trenutno: Termin')).toBeVisible()
  const task = state.tasks[0]
  await page.evaluate(async id=>{
    const cache = await caches.open('trenio-inbox')
    await cache.put('/received/test',Response.json({id,time:Date.now(),kind:'manual'}))
  },task.id)
  await page.getByLabel('Više mogućnosti').click()
  await button('Push obavijesti').click()
  await button('Odgodi 15 min').click()
  await expect(page.getByText('Podsjetnik je odgođen za 15 minuta.')).toBeVisible()
  expect(state.tasks[0].remind_at).toBe('2099-12-12T09:00:00.000Z')
  expect(state.tasks[0]).toHaveProperty('snooze_at')
})

test('offline build otvara spremljeni pregled i editor bez mreže te sprema nakon povratka', async ({page,context})=>{
  const state = await setupBackend(page)
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  await button('Dodaj zadatak').click()
  await page.getByLabel('Naziv zadatka').fill('Postojeći zadatak')
  await button('Spremi').click()
  await page.getByText('Postojeći zadatak',{exact:true}).waitFor()
  await page.getByLabel('Više mogućnosti').click()
  await button('Podaci i kopije').click()
  await button('Uključi rad bez mreže').click()
  await expect(button('Isključi rad bez mreže')).toBeEnabled()
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Postojeći zadatak',{exact:true})).toBeVisible()
  await button('Nova bilješka').click()
  await page.getByLabel('Naslov bilješke').fill('Lokalna bilješka')
  await page.getByRole('textbox',{name:'Sadržaj bilješke'}).fill('Uredio bez veze')
  await button('Na uređaj').click()
  await button('Lokalna bilješka').waitFor()
  await page.reload()
  await button('Lokalna bilješka').click()
  await expect(page.getByRole('textbox',{name:'Sadržaj bilješke'})).toContainText('Uredio bez veze')
  await context.setOffline(false)
  await button('Spremi').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(state.notes).toHaveLength(1)
})

test('tjedna kopija koristi odabranu mapu, čuva verzije i upozorava na izgubljen pristup', async ({page}) => {
  await page.setViewportSize({width:1366,height:900})
  await page.addInitScript(() => {
    Object.defineProperty(window, 'showDirectoryPicker', { value: async () => {
      const storage = await navigator.storage.getDirectory()
      return storage.getDirectoryHandle('Kopije', {create:true})
    } })
    FileSystemDirectoryHandle.prototype.queryPermission = async () => localStorage.getItem('deny-test') ? 'denied' : 'granted'
  })
  await setupBackend(page)
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  const open = async () => {
    await page.getByLabel('Više mogućnosti').click()
    await button('Podaci i kopije').click()
  }
  await open()
  page.once('dialog',d=>d.accept())
  await button('Odaberi mapu').click()
  await expect(page.getByText(/Provjereno na uređaju/)).toBeVisible()
  const fileCount = () => page.evaluate(async () => {
    const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle('Kopije')
    let count = 0
    for await (const handle of folder.values()) if (handle.kind === 'file') {
      const backup = JSON.parse(await (await handle.getFile()).text())
      if (backup.formatVersion === 10 && !backup.demo) count++
    }
    return count
  })
  expect(await fileCount()).toBe(1)
  await page.reload()
  await open()
  await expect(page.getByText(/Provjereno na uređaju/)).toBeVisible()
  expect(await fileCount()).toBe(1)
  await button('Izradi kopiju sada').click()
  await expect.poll(fileCount).toBe(2)
  await page.screenshot({path:'.local/ui-review/storage-desktop.png'})
  await page.evaluate(()=>localStorage.setItem('deny-test','true'))
  await button('Izradi kopiju sada').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('nije potvrđeno')
  expect(await fileCount()).toBe(2)
})

test('arhiva sortira po trenutku dovršavanja i odgoda iz obavijesti otvara samo aplikaciju',async ({page})=>{
  const state = await setupBackend(page)
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  for (const name of ['Prvi','Drugi','Treći']) {
    await button('Dodaj zadatak').click()
    await page.getByLabel('Naziv zadatka').fill(name)
    await button('Spremi').click()
    await page.getByText(name,{exact:true}).waitFor()
    if (name !== 'Treći') {
      const complete = button('Dovrši zadatak: ' + name)
      const before = structuredClone(state.tasks)
      page.once('dialog', dialog => dialog.dismiss())
      await complete.click()
      await expect(complete).toBeEnabled()
      expect(state.tasks).toEqual(before)
      page.once('dialog', dialog => dialog.accept())
      await complete.click()
      await expect(complete).toHaveCount(0)
    }
  }
  await page.evaluate(async id=>{
    const cache = await caches.open('trenio-inbox')
    await cache.put('/later/'+id,Response.json({id,until:Date.now()+900000}))
    navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{type:'trenio-task-reminder',taskId:id}}))
  },state.tasks[2].id)
  await expect(page.getByText('Podsjetnik je odgođen za 15 minuta.')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button('Otvori arhivu').click()
  await expect(page.locator('.task-content > span')).toHaveText(['Drugi','Prvi'])
  await expect(page.locator('.task-content').first()).toContainText('Dovršeno')
})

for (const width of [320,390,1366]) test('raspored, odabir kalendara i Dot ' + width, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 })
  const today = todayInZagreb()
  const state = await setupBackend(page)
  let settings = { state:'on', plans:true, deadlines:true, categories:null, externalRead:true, email:'owner@example.invalid', externalIds:[] as string[], dot:false }
  await page.route('**/functions/v1/calendar-sync', async route => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status:204, headers })
    const body = route.request().postDataJSON()
    if (body.action === 'sources') return route.fulfill({ headers, json:{ sources:[{id:'ext',summary:'Obitelj'}] } })
    if (body.action === 'save') settings = { ...settings, ...body }
    if (body.action === 'agenda') return route.fulfill({ headers, json:{
      events:settings.externalIds.length ? [
        {id:'1',title:'Ručak',start:today+'T13:00',end:today+'T14:00'},
        {id:'2',title:'Šetnja',start:addCalendarDays(today,1),end:addCalendarDays(today,2)},
      ] : [], reports:settings.dot ? [{ title:'Dnevni pregled · 0',text:'Nema planova ni rokova.' }] : [],
    } })
    return route.fulfill({ headers, json:settings })
  })
  await page.getByLabel('Više mogućnosti', { exact:true }).click()
  await page.getByRole('button', { name:'Kalendar',exact:true }).click()
  const panel = page.getByRole('dialog')
  await panel.getByLabel('Prenesi promjene termina u Trenio').check()
  await panel.getByLabel('Dot i automatsko planiranje').check()
  await panel.getByText('Ostali Google kalendari').click()
  await panel.getByLabel('Obitelj').check()
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  page.once('dialog', d => d.accept())
  await panel.getByRole('button', { name: 'Spremi odabir' }).click()
  await expect(panel.getByText(/Google je primio/)).toBeVisible()
  expect(settings).toMatchObject({ writeback:true,dot:true,externalIds:['ext'] })
  await page.keyboard.press('Escape')
  await expect(page.getByText('Ručak', { exact:true })).toBeVisible()
  await expect(page.getByText('Šetnja', { exact:true })).toHaveCount(0)
  await page.getByText('Dnevni pregled · 0').click()
  await expect(page.getByText('Nema planova ni rokova.')).toBeVisible()
  await page.screenshot({path:'.local/schedule-agenda-' + width + '.png'})
  await page.getByRole('button',{name:'Nadolazeće'}).click()
  await expect(page.getByText('Šetnja', { exact:true })).toBeVisible()
  await expect(page.getByText('Ručak', { exact:true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Ples')
  await page.getByLabel('Odredi vrijeme i trajanje').check()
  await page.getByLabel('Početak',{exact:true}).fill('18:15')
  state.rejectWrite = true
  const save = page.getByRole('button',{name:'Spremi',exact:true})
  await save.click()
  await expect(page.getByRole('alert')).toContainText('Spremanje nije uspjelo')
  await expect(page.getByLabel('Početak',{exact:true})).toHaveValue('18:15')
  state.rejectWrite = false
  await save.click()
  await expect(page.getByText(/18:15–18:45/)).toBeVisible()
  expect(state.tasks).toMatchObject([{start_time:'18:15', duration_minutes:30}])
})

for (const width of [320, 390, 1366]) test('brza sinkronizacija i ručni odabir ' + width, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 })
  const data = await setupBackend(page)
  let ready = false, reject = true, attempts = 0
  await page.route('**/functions/v1/calendar-sync', async route => {
    const request = route.request()
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const body = request.postDataJSON()
    if (body.action === 'agenda') return route.fulfill({ headers, json: { events: [], reports: [] } })
    if (body.action === 'sync') attempts++
    if (body.action === 'save') {
      expect(body.selection).toEqual([{ id: data.tasks[0].id, selected: true, dueSelected: false, version: 1 }])
      if (reject) { reject = false; return route.fulfill({ status: 409, headers, json: {} }) }
      Object.assign(data.tasks[0], { calendar_selected: true, calendar_due_selected: false, version: 2 })
      ready = true
    }
    await route.fulfill({ headers, json: { state: 'on', plans: true, deadlines: true, categories: null,
      email: 'owner@example.invalid', selectionReady: ready } })
  })
  const sync = page.getByRole('button', { name: 'Sinkroniziraj kalendar' })
  const panel = page.getByRole('dialog', { name: 'Kalendar' })
  await expect(sync).toBeEnabled()
  await sync.press('Enter')
  await expect(panel.getByText(/Nema aktivnih zadataka s datumom/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sync).toBeFocused()
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Kontrola')
  const toggle = page.getByRole('checkbox', { name: /Planirani zadatak/ })
  await expect(toggle).not.toBeChecked()
  const save = page.getByRole('button', { name: 'Spremi', exact: true })
  await save.click()
  await sync.click()
  const choice = panel.getByRole('group', {name:'Kontrola'}).getByRole('checkbox', {name:/Plan ·/})
  await choice.check()
  await expect(panel.getByText('Odabrani zadaci · 1 od 1')).toBeVisible()
  await page.screenshot({path:'.local/selection-' + width + '.png'})
  page.once('dialog', d => d.accept())
  await panel.getByRole('button', { name: 'Spremi odabir' }).click()
  await expect(panel.getByRole('alert')).toBeVisible()
  await expect(choice).toBeChecked()
  page.once('dialog', d => d.accept())
  await panel.getByRole('button', { name: 'Spremi odabir' }).click()
  await expect(panel.getByText(/Google je primio/)).toBeVisible()
  await page.keyboard.press('Escape')
  await sync.click()
  await expect(page.getByText(/Kalendar je usklađen/)).toBeVisible()
  await expect(panel).toHaveCount(0)
  expect(attempts).toBe(3)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({path:'.local/sync-home-' + width + '.png'})
  await page.getByText('Kontrola', { exact: true }).click()
  await expect(toggle).toBeChecked()
  await toggle.uncheck()
  data.rejectWrite = true
  await save.click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(toggle).not.toBeChecked()
  data.rejectWrite = false
  await save.click()
  await expect(toggle).toHaveCount(0)
  expect(data.tasks[0]).toMatchObject({calendar_selected: false})
})

for (const width of [320, 390, 1366]) test('plan i rok neovisno u obrascu i odabiru ' + width, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 })
  const data = await setupBackend(page)
  const day = todayInZagreb()
  const plan = page.getByRole('checkbox', { name: /Planirani zadatak/ })
  const deadline = page.getByRole('checkbox', { name: /^Rok/ })
  const save = page.getByRole('button', { name: 'Spremi', exact: true })
  await page.getByRole('button', { name: 'Dodaj zadatak', exact: true }).click()
  await page.getByLabel('Naziv zadatka').fill('Predaja dokumentacije')
  await expect(plan).not.toBeChecked()
  await expect(deadline).toBeDisabled()
  await page.getByLabel('Krajnji rok').fill(day)
  await deadline.press('Space')
  await expect(deadline).toBeChecked()
  await page.screenshot({path:'.local/split-task-' + width + '.png'})
  await save.click()
  await expect(page.getByText('Kalendar · rok')).toBeVisible()
  expect(data.tasks[0]).toMatchObject({calendar_selected: false, calendar_due_selected: true})
  await page.getByText('Predaja dokumentacije', { exact: true }).click()
  await expect(deadline).toBeChecked()
  await plan.check()
  data.rejectWrite = true
  await save.click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(plan).toBeChecked()
  await expect(deadline).toBeChecked()
  data.rejectWrite = false
  await save.click()
  await expect(page.getByText('Kalendar · plan i rok')).toBeVisible()
  await page.route('**/functions/v1/calendar-sync', async route => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const body = route.request().postDataJSON()
    if (body.action === 'agenda') return route.fulfill({ headers, json: { events: [], reports: [] } })
    if (body.action === 'save') {
      expect(body.selection).toEqual([{id:data.tasks[0].id, version:2, selected:true, dueSelected:false}])
      Object.assign(data.tasks[0], {calendar_due_selected:false, version:3})
    }
    await route.fulfill({ headers, json: { state:'on', plans:true, deadlines:true, categories:null, selectionReady:true, email:'owner@example.invalid' } })
  })
  await page.getByLabel('Više mogućnosti', { exact:true }).click()
  await page.getByRole('button', { name:'Kalendar',exact:true }).click()
  const panel = page.getByRole('dialog', { name:'Kalendar' })
  await panel.getByText('Odabrani zadaci · 1 od 1').click()
  const choices = panel.getByRole('group', {name:'Predaja dokumentacije'})
  await expect(choices.getByRole('checkbox',{name:/Plan ·/})).toBeChecked()
  await choices.getByRole('checkbox',{name:/Rok ·/}).uncheck()
  await page.screenshot({path:'.local/split-list-' + width + '.png'})
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  page.once('dialog', d => d.accept())
  await panel.getByRole('button', {name:'Spremi odabir'}).click()
  await expect(panel.getByText(/Google je primio/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Kalendar · plan', {exact:true})).toBeVisible()
  await expect(panel).toHaveCount(0)
  await page.locator('.task-content').getByText('Predaja dokumentacije', { exact:true }).click()
  await expect(plan).toBeChecked()
  await expect(deadline).not.toBeChecked()
  await plan.uncheck()
  await save.click()
  await expect(plan).toHaveCount(0)
  expect(data.tasks[0]).toMatchObject({calendar_selected:false,calendar_due_selected:false})
})
