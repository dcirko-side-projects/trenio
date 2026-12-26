import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { categoryPath, orderedCategories } from './categories'
import type { Category } from './domain'
import { calendarAction, type CalendarAction, type CalendarSettings, type CalendarStatus } from './calendar'

type Props = { categories: Category[]; online: boolean; result: string; close: () => void }

export function CalendarPanel({ categories, online, result, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<CalendarStatus>()
  const [settings, setSettings] = useState<CalendarSettings>({ plans: true, deadlines: true, categories: null })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const linked = status && status.state !== 'off' ? status : null
  const confirm = linked?.state === 'confirm'
  const changed = linked && (settings.plans !== linked.plans || settings.deadlines !== linked.deadlines ||
    JSON.stringify(settings.categories) !== JSON.stringify(linked.categories))
  const ids = [...orderedCategories(categories).map(c => c.id), 'none']
  const valid = (settings.plans || settings.deadlines) && (!settings.categories || ids.some(id => settings.categories!.includes(id)))

  async function run(action: CalendarAction) {
    if (action === 'disconnect' && !confirm && !window.confirm('Prekinuti vezu? Postojeći događaji ostaju u kalendaru i više se neće ažurirati.')) return
    if (action === 'save' && !confirm && changed && !window.confirm('Spremiti odabir? Događaji koje isključiš uklonit će se iz kalendara. Zadaci ostaju u Treniu.')) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const row = await calendarAction(action, action === 'save' ? settings : undefined, linked?.approval)
      setStatus(row)
      if (row.state !== 'off') setSettings({ plans: row.plans, deadlines: row.deadlines, categories: row.categories })
      if (row.state === 'on' && !row.failure && !row.waiting && !row.busy && (action === 'sync' || action === 'save')) {
        setMessage('Google je primio promjene. Samsung Kalendar prikazat će ih nakon osvježavanja.')
      }
    } catch {
      setError(action === 'status' ? 'Povezivanje trenutačno nije dostupno. Provjeri vezu ili postavke poslužitelja.'
        : 'Radnja nije potvrđena. Provjeri stanje veze ili pokušaj ponovno.')
    } finally { setBusy(false) }
  }

  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.querySelector('h2')?.focus()
    if (location.hash.startsWith('#calendar=')) history.replaceState(history.state, '', location.pathname + location.search)
    if (!online) return
    const timer = setTimeout(() => void run('status'), 0)
    return () => clearTimeout(timer)
    // Only load on entry. Reconnecting must not overwrite edits.
  }, [])

  return <dialog ref={dialog} className="edit-dialog calendar-panel" aria-labelledby="calendar-title" onClose={close}>
    <header className="dialog-header">
      <h2 tabIndex={-1} id="calendar-title">Kalendar</h2>
      <button className="icon-button" aria-label="Zatvori kalendar" onClick={() => dialog.current?.close()}><X size={20} /></button>
    </header>
    <div className="calendar-content">
      <h3>Samsung Kalendar</h3>
      <p className="quiet">Koristi Google račun koji je već na mobitelu. Aplikaciju Google Kalendar ne moraš otvarati.</p>
      {!online && <p className="error" role="alert">Za povezivanje trebaš internet.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {online && !status && !busy && <button className="text-button" onClick={() => run('status')}>Pokušaj ponovno</button>}
      {status?.state === 'off' && <>
        {result === 'cancel' && <p role="status">Povezivanje je otkazano.</p>}
        {result === 'error' && <p className="error" role="alert">Google nije potvrdio pristup. Pokušaj ponovno i dopusti pristup kalendarima koje stvori Trenio.</p>}
        <p>Trenio će dodati dva kalendara za planirane zadatke i rokove. Odabir potvrđuješ nakon prijave.</p>
        <button className="primary-button" disabled={busy || !online} onClick={() => run('connect')}>Poveži Google račun</button>
      </>}
      {linked && <>
        <div className="calendar-account"><strong>{confirm ? 'Potvrdi račun' : 'Povezani račun'}</strong>
          <span>{linked.email}</span>
          {linked.synced && <small>Zadnja sinkronizacija s Googleom · {new Date(linked.synced).toLocaleString('hr-HR', { timeZone: 'Europe/Zagreb', dateStyle: 'short', timeStyle: 'short' })}</small>}
        </div>
        {linked.failure === 'reauthorize' ? <p className="error" role="alert">Google traži novu prijavu. Prekini vezu pa ponovno poveži račun.</p>
          : linked.failure === 'retry' ? <p className="error" role="alert">Sinkronizacija nije završena. Trenio će pokušati ponovno.</p>
          : !confirm && (linked.busy || linked.waiting || linked.failure === 'partial') && <p role="status">Promjene čekaju završetak sinkronizacije.</p>}
        <fieldset disabled={busy || !online || linked.busy || linked.failure === 'reauthorize'}>
          <legend>Što prikazati</legend>
          <label><input type="checkbox" checked={settings.plans} onChange={e => setSettings({ ...settings, plans: e.target.checked })} />Trenio · planirani zadaci</label>
          <label><input type="checkbox" checked={settings.deadlines} onChange={e => setSettings({ ...settings, deadlines: e.target.checked })} />Trenio – Rokovi</label>
          <label><input type="checkbox" checked={!settings.categories} onChange={e => setSettings({ ...settings, categories: e.target.checked ? null : [] })} />Sve kategorije, uključujući nove</label>
          {settings.categories && <div className="calendar-categories">{ids.map(id => <label key={id}>
            <input type="checkbox" checked={settings.categories!.includes(id)} onChange={e => setSettings({ ...settings,
              categories: e.target.checked ? [...settings.categories!, id] : settings.categories!.filter(item => item !== id) })} />
            {categoryPath(categories, id)}
          </label>)}</div>}
          {!valid && <p className="quiet">Odaberi barem jednu vrstu i jednu kategoriju.</p>}
          <p className="quiet">Google prima nazive, datume i poveznice aktivnih zadataka s datumom. Uređuj ih u Treniu. Promjene iz kalendara ne prenose se natrag.</p>
          <button className="primary-button" disabled={!valid} onClick={() => run(confirm || changed ? 'save' : 'sync')}>
            {confirm ? 'Pokreni sinkronizaciju' : changed ? 'Spremi odabir' : 'Sinkroniziraj sada'}
          </button>
        </fieldset>
        {(linked.busy || error) && <button className="text-button" disabled={busy || !online} onClick={() => run('status')}>Provjeri stanje</button>}
        <button className="text-button" disabled={busy || !online || linked.busy} onClick={() => run('disconnect')}>{confirm ? 'Odustani' : 'Prekini vezu'}</button>
      </>}
      <p role="status" className="quiet">{busy ? 'Molim pričekaj…' : message}</p>
      <details>
        <summary>Kako ih prikazati na Samsungu?</summary>
        <p>U Samsung Kalendaru otvori izbornik → Upravljanje kalendarima. Pod povezanim Google računom uključi Trenio i Trenio – Rokovi. U izborniku dodirni Sinkroniziraj sada.</p>
        <p>Ako ih nema, u postavkama telefona provjeri je li uključena sinkronizacija kalendara za taj Google račun.</p>
      </details>
    </div>
  </dialog>
}
