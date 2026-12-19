import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Data } from './domain'
import { parseBackup, type Backup } from './backup'
import { restoreBackup } from './data'
import { backupFolder, directoryPicker, localWork, type BackupFolder, type LocalWork } from './deviceStorage'

type Props = {
  owner: string
  data: Data
  offline?: LocalWork
  config?: BackupFolder
  onOffline: (work?: LocalWork) => void
  onBackup: (force?: boolean) => Promise<void>
  onClose: () => void
  onRestore: () => Promise<void>
}

export function StoragePanel({ owner, data, offline, config, onOffline, onBackup, onClose, onRestore }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [backup, setBackup] = useState<Backup>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const empty = !data.tasks.length && !data.categories.length && !data.notes.length && !offline?.drafts.length
  useEffect(() => { dialog.current?.showModal() }, [])

  async function perform(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await action() }
    catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) setError(err instanceof Error && !(err instanceof DOMException) ? err.message : 'Radnja nije uspjela. Provjeri dopuštenja i prostor na uređaju.')
    } finally { setBusy(false) }
  }
  return <dialog ref={dialog} className="edit-dialog storage-panel" aria-labelledby="storage-title" onCancel={e => { if (busy) e.preventDefault() }} onClose={onClose}>
    <header className="dialog-header"><h2 id="storage-title" tabIndex={-1} autoFocus>Podaci i kopije</h2><button className="icon-button" disabled={busy} aria-label="Zatvori podatke" onClick={onClose}><X size={20} /></button></header>
    <fieldset className="draft-fields" disabled={busy}>
      {error && <p className="error" role="alert">{error}</p>}
      <h3>Rad bez mreže</h3>
      <p className="quiet">Na ovom uređaju čuvaju se sadržaj i lokalni nacrti do odjave. Uključi samo na privatnom uređaju. Nakon povratka veze otvori svaki nacrt i spremi ga za sinkronizaciju.</p>
      <button className="text-button" disabled={!!offline?.drafts.length || !navigator.onLine} onClick={() => void perform(async () => {
        if (!offline) {
          if (!('serviceWorker' in navigator)) throw new Error('Preglednik ne podržava pokretanje bez mreže.')
          await navigator.serviceWorker.register('/task-push-sw.js')
          await navigator.serviceWorker.ready
        }
        onOffline(await localWork(owner, old => offline ? undefined : old ?? { snapshot: data, drafts: [] }))
      })}>{offline ? 'Isključi rad bez mreže' : 'Uključi rad bez mreže'}</button>
      {offline?.drafts.length ? <p className="quiet">Prvo spremi ili odbaci lokalne nacrte.</p> : null}
      <h3>Tjedne sigurnosne kopije</h3>
      <p className="quiet">Na laptopu odaberi privatni OneDrive → Trenio → Sigurnosne kopije. Trenio zapisuje novu datoteku dok je otvoren i povezan. OneDrive obavlja sinkronizaciju. Starije kopije ostaju sačuvane.</p>
      {config && <p>Mapa <strong>{config.folder.name}</strong> · {config.last ? 'Provjereno na uređaju ' + new Date(config.last).toLocaleString('hr') : 'Čeka prvu kopiju'}</p>}
      {directoryPicker() ? <button className="text-button" disabled={!navigator.onLine} onClick={() => void perform(async () => {
        const folder = await directoryPicker()!.call(window, { mode: 'readwrite' })
        if (!window.confirm(`Potvrdi da je „${folder.name}” privatna mapa za kopije. Prva kopija izradit će se odmah.`)) return
        await backupFolder(owner, () => ({ folder }))
        await onBackup(true)
      })}>{config ? 'Promijeni mapu' : 'Odaberi mapu'}</button> : <p className="quiet">Za odabir mape koristi Edge ili Chrome na laptopu.</p>}
      {config && <>
        <button className="text-button" disabled={!navigator.onLine} onClick={() => void perform(() => onBackup(true))}>Izradi kopiju sada</button>
        <button className="text-button" onClick={() => void perform(async () => {
          await backupFolder(owner, () => undefined)
          await onBackup()
        })}>Isključi kopiranje</button>
      </>}
      <h3>Uvoz iz JSON kopije</h3>
      <p className="quiet">Pregledaj sadržaj prije uvoza. Vraćanje je moguće samo u prazan prostor. Ručni podsjetnici i push pretplata izostavljeni su iz kopije.</p>
      <label className="file-choice">Odaberi JSON kopiju<input type="file" aria-label="Odaberi JSON kopiju" accept=".json,application/json" onChange={event => {
        const file = event.target.files?.[0]
        setBackup(undefined)
        if (file) void perform(async () => {
          if (file.size > 10 * 1024 * 1024) throw new Error('Sigurnosna kopija prelazi dopuštenih 10 MB.')
          setBackup(parseBackup(await file.text()))
        })
      }} /></label>
      {backup && <div>
        <p>{new Date(backup.exportedAt).toLocaleString('hr')} · Kategorije ({backup.categories.length}) · Zadaci ({backup.tasks.length}) · Sadržaj ({backup.notes.length})</p>
        <p>{[...backup.tasks, ...backup.notes].slice(0, 3).map(item => item.title).join(' · ')}</p>
        {!empty && <p className="quiet">Prostor sadrži podatke ili nacrte. Uvoz je blokiran.</p>}
        <button className="primary-button" disabled={!empty || !navigator.onLine} onClick={() => void perform(async () => {
          if (!window.confirm('Vratiti provjerenu kopiju u prazan prostor?')) return
          await restoreBackup(backup)
          await onRestore()
          onClose()
        })}>Vrati kopiju</button>
      </div>}
      {busy && <p role="status">Provjera i spremanje…</p>}
    </fieldset>
  </dialog>
}
