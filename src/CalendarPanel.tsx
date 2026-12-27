import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { categoryPath, orderedCategories } from './categories'
import type { Category } from './domain'
import { calendarSources, calendarAction, type CalendarAction, type CalendarSettings, type CalendarStatus } from './calendar'

type Props = { categories: Category[]; online: boolean; result: string; close: () => void }

export function CalendarPanel({ categories, online, result, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<CalendarStatus>()
  const [settings, setSettings] = useState<CalendarSettings>({ plans: true, deadlines: true, categories: null })
  const [sources, setSources] = useState<{ id: string; summary: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const linked = status && status.state !== 'off' ? status : null
  const confirm = linked?.state === 'confirm'
  const changed = linked && (!!settings.writeback !== !!linked.writeback || !!settings.dot !== !!linked.dot ||
    JSON.stringify(settings.externalIds ?? []) !== JSON.stringify(linked.externalIds ?? []) ||
    settings.plans !== linked.plans || settings.deadlines !== linked.deadlines ||
    JSON.stringify(settings.categories) !== JSON.stringify(linked.categories))
  const ids = [...orderedCategories(categories).map(c => c.id), 'none']
  const canPlan = settings.writeback && settings.plans && (!settings.categories || settings.categories.includes('none'))
  const valid = (!settings.dot || canPlan) && (settings.plans || settings.deadlines) && (!settings.categories || ids.some(id => settings.categories!.includes(id)))

  async function run(action: CalendarAction) {
    if (action === 'disconnect' && !confirm && !window.confirm('Prekinuti vezu? Postojeći događaji ostaju u kalendaru i više se neće ažurirati.')) return
    if (action === 'save' && !confirm && changed && !window.confirm('Spremiti odabir? Događaji koje isključiš uklonit će se iz kalendara. Zadaci ostaju u Treniu.')) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const row = await calendarAction(action, action === 'save' ? settings : undefined, linked?.approval)
      setStatus(row)
      if (row.state !== 'off') setSettings({ plans: row.plans, deadlines: row.deadlines, categories: row.categories,
        writeback: !!row.writeback, dot: !!row.dot, externalIds: row.externalIds ?? [] })
      if (row.state === 'on' && row.externalRead && action === 'status') setSources(await calendarSources())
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
        {result === 'error' && <p className="error">Dodatna privola nije potvrđena. Upotrijebi isti Google račun.</p>}
        {linked.failure === 'availability' && <p className="error" role="alert">Provjeri odabrane kalendare. Dok nema podataka o zauzetosti, automatsko planiranje čeka.</p>}
        {!!linked.blocked && <p role="status">Zahtjevi bez slobodnog termina ({linked.blocked}) čekaju u kalendaru. Promijeni dan ili trajanje.</p>}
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
          {!valid && !settings.dot && <p className="quiet">Odaberi barem jednu vrstu i jednu kategoriju.</p>}
          <p className="quiet">Google prima naziv, datum, vrijeme i poveznicu zadatka.</p>
          <label><input type="checkbox" checked={!!settings.writeback} onChange={e => setSettings({ ...settings, writeback: e.target.checked, dot: e.target.checked && settings.dot })} />Prenesi promjene termina u Trenio</label>
          {settings.writeback && <p className="quiet">Pomicanje događaja mijenja zadatak. Kod sukoba vrijedi verzija iz Trenija. Izbrisani događaj vraća se dok je zadatak aktivan.</p>}
          <label><input type="checkbox" checked={!!settings.dot} disabled={!canPlan && !settings.dot} onChange={e => setSettings({ ...settings, dot: e.target.checked })} />Dot i automatsko planiranje</label>
          {!canPlan && <p className="quiet">Za Dot uključi prijenos promjena, planirane zadatke i zadatke bez kategorije.</p>}
          {settings.dot && <div className="calendar-categories">
            <p>U kalendaru Trenio dodaj „Trenio: Naziv” za novi zadatak ili cjelodnevni „Planiraj 45: Naziv” za prvi slobodan termin od 8 do 20 h. Bez broja traži se 30 min. Planiranje pokriva danas i sljedećih 30 dana.</p>
            <p>Dot može promijeniti naziv i termin plana. Za odgodu bez promjene ponavljanja pomakni događaj i dodaj „Odgodi:” ispred naziva. Dnevni i tjedni pregledi planova i rokova vidljivi su u kalendaru u 8 h, tjedni ponedjeljkom.</p>
          </div>}
          {!confirm && <details open={result === 'sources' || undefined}>
            <summary>Ostali Google kalendari</summary>
            <p>Odaberi do 10 kalendara za Danas, Nadolazeće i traženje slobodnih termina. Događaji se samo čitaju.</p>
            {!linked.externalRead ? <>
              {changed && <p className="quiet">Prvo spremi promjene odabira.</p>}
              <button className="text-button" disabled={!!changed} onClick={() => run('authorizeRead')}>Dopusti čitanje preko Googlea</button>
            </>
              : <>
                {!sources.length && !busy && <p className="quiet">Nema dostupnih kalendara.</p>}
                {sources.map(source => {
                  const selected = settings.externalIds ?? []
                  const checked = selected.includes(source.id)
                  return <label key={source.id}><input type="checkbox" checked={checked} disabled={!checked && selected.length >= 10}
                    onChange={() => setSettings({ ...settings, externalIds: checked ? selected.filter(id => id !== source.id) : [...selected, source.id] })} />{source.summary}</label>
                })}
                {!!settings.externalIds?.length && <button className="text-button" onClick={() => setSettings({ ...settings, externalIds: [] })}>Ukloni odabir kalendara</button>}
              </>}
          </details>}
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
