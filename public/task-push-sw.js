const isTaskId = id => typeof id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
const reminderBodies = new Map([
  ['before_due', 'Trenio · Rok je za tri dana'],
  ['due_today', 'Trenio · Rok je danas'],
  ['overdue', 'Trenio · Rok je istekao'],
])

// The build inserts only public, same-origin files. API and authentication calls never enter the shell cache.
const files = /*BUILD_FILES*/[]
const shell = 'trenio-shell-dev'
const inbox = 'trenio-inbox'
self.addEventListener('install', event => event.waitUntil((async () => {
  if (files.length) await (await caches.open(shell)).addAll(files.map(path => new Request(path, { cache: 'reload' })))
  await self.skipWaiting()
})()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('trenio-shell-') && key !== shell) await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !files.includes(url.pathname)) return
  event.respondWith(fetch(event.request).catch(async () =>
    (await (await caches.open(shell)).match(url.pathname)) || Response.error()))
})

async function remember(reminder) {
  const cache = await caches.open(inbox)
  if (await cache.match('/signed-out')) return false
  const key = '/received/' + encodeURIComponent(reminder.taskId + '-' + reminder.remindAt)
  await cache.put(key, Response.json({ id: reminder.taskId, time: Date.now(), kind: reminder.kind }))
  const keys = (await cache.keys()).filter(req => new URL(req.url).pathname.startsWith('/received/'))
  for (const old of keys.slice(0, -50)) await cache.delete(old)
  return true
}

self.addEventListener('push', event => {
  let reminder
  try { reminder = event.data?.json() } catch { return }
  if (!isTaskId(reminder?.taskId) || typeof reminder.title !== 'string' || !reminder.title.trim()) return
  event.waitUntil((async () => {
    if (!await remember(reminder)) return
    await self.registration.showNotification(reminder.title, {
    actions: [{ action: 'later', title: 'Odgodi 15 min' }],
    body: reminderBodies.get(reminder.kind) ?? 'Trenio · Podsjetnik za zadatak',
    icon: '/icons/trenio-192.png',
    tag: `task-${reminder.taskId}-${reminder.remindAt}`,
    data: { taskId: reminder.taskId },
    })
  })())
})

self.addEventListener('notificationclick', event => {
  const taskId = event.notification.data?.taskId
  event.notification.close()
  if (!isTaskId(taskId)) return
  event.waitUntil((async () => {
    const cache = await caches.open(inbox)
    if (await cache.match('/signed-out')) return
    if (event.action === 'later') await cache.put('/later/' + taskId, Response.json({ id: taskId, until: Date.now() + 900000 }))
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const app = windows.find(client => new URL(client.url).pathname === '/')
    if (app) {
      await app.focus()
      app.postMessage({ type: 'trenio-task-reminder', taskId })
    } else {
      await self.clients.openWindow(`/#task=${taskId}`)
    }
  })())
})
