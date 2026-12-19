import { useCallback, useEffect, useState } from 'react'
import { backupFolder, localWork, weeklyBackup, type BackupFolder, type Draft, type LocalWork } from './deviceStorage'
import type { Data } from './domain'

export function useDevice(owner: string | undefined, data: Data, ready: boolean, online: boolean) {
  const [work, setWork] = useState<LocalWork>()
  const [folder, setFolder] = useState<BackupFolder>()
  const [warning, setWarning] = useState('')
  const [backupWarning, setBackupWarning] = useState('')

  const checkBackup = useCallback(async (force = false) => {
    if (!owner || !online) return
    try {
      const current = await backupFolder(owner)
      setFolder(current)
      if (current) setFolder(await weeklyBackup(owner, force))
      setBackupWarning('')
    } catch {
      setBackupWarning('Sigurnosna kopija nije potvrđena. Provjeri vezu, prostor i pristup mapi u Podaci i kopije.')
      if (force) throw new Error('Spremanje kopije nije potvrđeno. Provjeri dopuštenja za mapu i vezu.')
    }
  }, [owner, online])

  useEffect(() => {
    if (!owner) return
    let active = true
    localWork(owner).then(value => {
      if (!active || !value) return
      setWork(value)
      if ('serviceWorker' in navigator && navigator.onLine) void navigator.serviceWorker.register('/task-push-sw.js').catch(() => setWarning('Nije moguće osvježiti aplikaciju za rad bez mreže.'))
    }).catch(() => { if (active) setWarning('Lokalna pohrana nije dostupna.') })
    return () => { active = false }
  }, [owner])

  const enabled = !!work
  useEffect(() => {
    if (!owner || !ready || !enabled) return
    void localWork(owner, current => current && { ...current, snapshot: data })
      .catch(() => setWarning('Lokalna kopija za rad bez mreže nije osvježena.'))
  }, [data, owner, ready, enabled])

  useEffect(() => {
    if (!owner || !ready || !online) return
    void checkBackup()
    const timer = window.setInterval(() => void checkBackup(), 3600000)
    return () => clearInterval(timer)
  }, [owner, ready, online, checkBackup])

  async function changeDraft(id: string, draft?: Draft) {
    if (!owner) return
    const saved = await localWork(owner, current => {
      if (!current) return
      const drafts = current.drafts.filter(item => item.localId !== id)
      if (draft) drafts.unshift({ ...draft, localId: id })
      return { ...current, drafts }
    }).catch(() => undefined)
    if (!saved) throw new Error('Nacrt nije zapisan na uređaj. Provjeri slobodan prostor i postavke rada bez mreže.')
    setWork(saved)
  }

  return { work, setWork, folder, checkBackup, warning: warning || backupWarning, changeDraft,
    reset: () => { setWork(undefined); setFolder(undefined); setWarning(''); setBackupWarning('') } }
}
