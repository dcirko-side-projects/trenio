import { updatePushDevice } from './data'
import { validTaskId } from './reminders'

export type NotificationItem = { id: string; time: number; kind: string }

export async function notificationItems() {
  if (!('caches' in window)) return []
  const cache = await caches.open('trenio-inbox')
  const rows: NotificationItem[] = []
  for (const key of await cache.keys()) {
    if (!new URL(key.url).pathname.startsWith('/received/')) continue
    const row = await (await cache.match(key))?.json()
    if (validTaskId(row?.id)) rows.push(row)
  }
  return rows.sort((a, b) => b.time - a.time)
}

export async function pendingSnooze(id: string) {
  if (!('caches' in window)) return
  const cache = await caches.open('trenio-inbox')
  const key = '/later/' + id
  const request = await (await cache.match(key))?.json()
  if (!request || request.id !== id) return
  if (request.until <= Date.now()) { await cache.delete(key); return }
  return { until: new Date(request.until).toISOString(), clear: () => cache.delete(key) }
}

export async function clearNotifications() {
  if ('caches' in window) {
    const cache = await caches.open('trenio-inbox')
    await cache.put('/signed-out', new Response('1'))
    for (const req of await cache.keys()) if (new URL(req.url).pathname !== '/signed-out') await cache.delete(req)
  }
  const worker = await navigator.serviceWorker?.getRegistration()
  if (worker?.getNotifications) for (const item of await worker.getNotifications()) item.close()
  return worker
}

export async function detachPush() {
  const worker = await clearNotifications()
  const device = await worker?.pushManager?.getSubscription()
  if (!device) return
  // Local sign-out must remain possible if a push endpoint has expired.
  const removed = await updatePushDevice(device.endpoint, undefined, true).then(() => true, () => false)
  const unsubscribed = await device.unsubscribe().catch(() => false)
  if (!removed && !unsubscribed) throw new Error('Push je utišan. Odjava pretplate nije potvrđena. Pokušaj ponovno.')
}
