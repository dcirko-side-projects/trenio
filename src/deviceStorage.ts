import type { Data, Note, Task } from './domain'
import { backupFile, parseBackup } from './backup'
import { loadData } from './data'
import { splitCalendarChoice, todayInZagreb } from './domain'

export type Draft = { kind: 'task'; item: Task; reminderInput?: string } | { kind: 'note'; item: Note }
export type PendingDraft = Draft & { localId: string }
export type LocalWork = { snapshot: Data; drafts: PendingDraft[] }
export type BackupFolder = { folder: FileSystemDirectoryHandle; last?: string }

const store = 'items'
function openStore() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('trenio-device', 1)
    req.onupgradeneeded = () => req.result.createObjectStore(store)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

// Keep the read and update in one transaction so other tabs cannot lose pending drafts.
async function deviceValue<T>(key: string, change?: (old: T | undefined) => T | undefined) {
  const db = await openStore()
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(store, change ? 'readwrite' : 'readonly')
      const table = tx.objectStore(store)
      const req = table.get(key)
      let value: T | undefined
      req.onsuccess = () => {
        value = req.result
        if (!change) return
        value = change(value)
        if (value === undefined) table.delete(key)
        else table.put(value, key)
      }
      tx.oncomplete = () => resolve(value)
      tx.onabort = () => reject(new Error('Lokalna pohrana nije dostupna.'))
    })
  } finally { db.close() }
}

export async function localWork(owner: string, change?: (old?: LocalWork) => LocalWork | undefined) {
  const work = await deviceValue<LocalWork>('offline:' + owner, change)
  if (work) {
    work.snapshot.tasks = work.snapshot.tasks.map(task => splitCalendarChoice(task))
    for (const draft of work.drafts) if (draft.kind === 'task') draft.item = splitCalendarChoice(draft.item)
  }
  return work
}
export const backupFolder = (owner: string, change?: (old?: BackupFolder) => BackupFolder | undefined) =>
  deviceValue<BackupFolder>('backup:' + owner, change)

export async function clearDevice(owner: string) {
  await Promise.all([localWork(owner, () => undefined), backupFolder(owner, () => undefined)])
}

export type DirectoryPicker = (options: { mode: 'readwrite' }) => Promise<FileSystemDirectoryHandle>
export function directoryPicker() {
  return (window as Window & { showDirectoryPicker?: DirectoryPicker }).showDirectoryPicker
}

export function needsBackup(last?: string, now = Date.now()) {
  return !last || now - Date.parse(last) >= 7 * 86400000
}

export async function saveToFolder(folder: FileSystemDirectoryHandle, data: Data) {
  const json = backupFile(data)
  const { exportedAt } = parseBackup(json)
  const name = 'trenio-' + todayInZagreb(new Date(exportedAt)) + '-' + crypto.randomUUID() + '.json'
  const handle = await folder.getFileHandle(name, { create: true })
  if ((await handle.getFile()).size) throw new Error('Datoteka već postoji.')
  const writer = await handle.createWritable()
  await writer.write(json)
  await writer.close()
  const file = await handle.getFile()
  if (await file.text() !== json) throw new Error('Kopija ne odgovara izvozu.')
  return exportedAt
}

export async function weeklyBackup(owner: string, force = false) {
  const execute = async () => {
    const config = await backupFolder(owner)
    if (!config || (!force && !needsBackup(config.last))) return config
    const handle = config.folder as FileSystemDirectoryHandle & { queryPermission: (options: { mode: 'readwrite' }) => Promise<PermissionState> }
    if (await handle.queryPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('Ponovno odaberi privatnu mapu za sigurnosne kopije.')
    const data = await loadData()
    const last = await saveToFolder(config.folder, data)
    return backupFolder(owner, old => old ? { ...old, last } : undefined)
  }
  return navigator.locks ? navigator.locks.request('trenio-backup', execute) : execute()
}
