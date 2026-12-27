import { createClient } from '@supabase/supabase-js'
import type { Category, Data, Note, Task } from './domain'
import type { JSONContent } from '@tiptap/react'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
export const supabase = url && key ? createClient(url, key) : null
export const configurationIncomplete = Boolean(url) !== Boolean(key)

export class VersionConflict extends Error {}

type TaskRow = { calendar_selected?: boolean; calendar_due_selected?: boolean; start_time?: string | null; duration_minutes?: number | null; repeat_weekdays?: number[] | null; skipped_at?: string | null; deferred_until?: string | null; snooze_at?: string | null; id: string; title: string; category_id: string | null; planned_date: string | null; due_date: string | null; repeat_frequency: NonNullable<Task['recurrence']>['frequency'] | null; repeat_planned_day: number | null; repeat_due_day: number | null; remind_at?: string | null; completed_at: string | null; pinned: boolean; version: number }
type NoteRow = { kind: 'note' | 'plan' | 'idea'; id: string; title: string; category_id: string | null; body: JSONContent; archived_at: string | null; pinned: boolean; version: number }

async function loadRows<T>(table: 'categories' | 'tasks' | 'notes'): Promise<T[]> {
  const rows: T[] = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase!.from(table).select('*').order('id').range(offset, offset + 499)
    if (error) throw new Error('Podaci nisu učitani. Provjeri vezu i postavke baze.')
    rows.push(...(data ?? []) as T[])
    if (!data || data.length < 500) return rows
  }
}

export async function loadData(): Promise<Data> {
  if (!supabase) throw new Error('Nedostaje povezivanje s bazom.')
  const access = await supabase.rpc('is_app_owner')
  if (access.error) throw new Error('Vezu s bazom nije moguće provjeriti. Provjeri internet i je li migracija primijenjena.')
  if (!access.data) throw new Error('Ovaj račun nema pristup Treniju. Prijavi se vlasničkim računom.')
  const [categories, tasks, notes] = await Promise.all([
    loadRows<{ id: string; name: string; parent_id?: string | null; icon?: string; color?: string; sort_order?: number; version?: number }>('categories'),
    loadRows<TaskRow>('tasks'),
    loadRows<NoteRow>('notes'),
  ])
  return {
    categories: categories.map(row => ({ id: row.id, name: row.name, parentId: row.parent_id ?? null, icon: row.icon ?? 'folder', color: row.color ?? '#B4D6D3', sortOrder: row.sort_order ?? 0, version: row.version ?? 1 })),
    tasks: tasks.map(row => ({ id: row.id, title: row.title, categoryId: row.category_id,
      deferredUntil: row.deferred_until, skippedAt: row.skipped_at, snoozeAt: row.snooze_at,
      recurrence: row.repeat_frequency ? { ...(row.repeat_weekdays ? { weekdays: row.repeat_weekdays } : {}), frequency: row.repeat_frequency, plannedDay: row.repeat_planned_day, dueDay: row.repeat_due_day } : null,
      calendarPlan: !!(row.deferred_until || row.planned_date) && !!row.calendar_selected,
      calendarDue: !!row.due_date && !!(row.calendar_due_selected ?? row.calendar_selected),
      startTime: row.start_time, durationMinutes: row.duration_minutes,
      plannedDate: row.planned_date, dueDate: row.due_date, remindAt: row.remind_at, completedAt: row.completed_at, pinned: row.pinned, version: row.version })),
    notes: notes.map(row => ({ kind: row.kind ?? 'note', id: row.id, title: row.title, categoryId: row.category_id,
      body: row.body, archivedAt: row.archived_at, pinned: row.pinned, version: row.version })),
  }
}

export async function saveRecord(kind: 'task' | 'note', item: Task | Note, ownerId: string, existing: boolean) {
  if (!supabase) return
  const common = { title: item.title.trim(), category_id: item.categoryId, pinned: item.pinned }
  const payload = 'plannedDate' in item
    ? { ...common, planned_date: item.plannedDate, due_date: item.dueDate,
      calendar_selected: !!(item.deferredUntil || item.plannedDate) && !!item.calendarPlan,
      calendar_due_selected: !!item.dueDate && !!item.calendarDue,
      start_time: item.startTime ?? null, duration_minutes: item.durationMinutes ?? null,
      deferred_until: item.deferredUntil ?? null, skipped_at: item.skippedAt ?? null,
      repeat_weekdays: item.recurrence?.weekdays ?? null,
      repeat_frequency: item.recurrence?.frequency ?? null,
      repeat_planned_day: item.recurrence?.plannedDay ?? null, repeat_due_day: item.recurrence?.dueDay ?? null,
      completed_at: item.completedAt, remind_at: item.remindAt }
    : { ...common, kind: item.kind, body: item.body, archived_at: item.archivedAt }
  const table = kind === 'task' ? 'tasks' : 'notes'
  const result = existing
    ? await supabase.from(table).update(payload).eq('id', item.id).eq('version', item.version).select('id').maybeSingle()
    : await supabase.from(table).insert({ ...payload, id: item.id, owner_id: ownerId }).select('id').single()
  if (result.error) throw new Error('Spremanje nije uspjelo. Tvoj unos ostaje ovdje; provjeri vezu i pokušaj ponovno.')
  if (!result.data) throw new VersionConflict('Stavka je promijenjena na drugom uređaju ili izbrisana. Tvoj unos je sačuvan u obrascu. Zatvori ga za dohvat novije verzije ili kopiraj unos prije ponovnog uređivanja.')
}

export async function deleteRecord(kind: 'task' | 'note', item: Task | Note) {
  if (!supabase) return
  const { data, error } = await supabase.from(kind === 'task' ? 'tasks' : 'notes').delete()
    .eq('id', item.id).eq('version', item.version).select('id').maybeSingle()
  if (error) throw new Error('Brisanje nije uspjelo. Pokušaj ponovno.')
  if (!data) throw new Error('Stavka je u međuvremenu promijenjena. Osvježi podatke prije brisanja.')
}

export async function createLinkedTask(note: Note, path: number[], taskId: string) {
  if (!supabase) return
  const { error } = await supabase.rpc('create_linked_task', { note_id: note.id, expected_version: note.version, draft: note, item_path: path, task_id: taskId })
  if (error?.code === '40001') throw new VersionConflict('Stavka je promijenjena na drugom uređaju. Tvoj unos je sačuvan; zatvori obrazac za dohvat novije verzije.')
  if (error) throw new Error('Povezivanje nije uspjelo. Tvoj unos je sačuvan. Provjeri vezu i pokušaj ponovno; ako je zapis već spremljen, osvježi podatke.')
}

export async function saveCategory(category: Category, position: number) {
  if (!supabase) return
  const { error } = await supabase.rpc('save_category', { target_id: category.id, category_name: category.name.trim(), parent: category.parentId ?? null, category_icon: category.icon ?? 'folder', category_color: category.color ?? '#B4D6D3', expected_version: category.version ?? 0, target_position: position })
  if (error?.code === '40001') throw new Error('Kategorija je promijenjena na drugom uređaju. Zatvori obrazac i osvježi podatke prije ponovnog uređivanja.')
  if (error) throw new Error('Kategorija nije spremljena. Provjeri vezu, naziv i dopuštene dvije razine. Unos je sačuvan.')
}

export async function removeCategory(id: string, version: number) {
  if (!supabase) return
  const { error } = await supabase.rpc('delete_category', { target_id: id, expected_version: version })
  if (error?.code === '40001') throw new VersionConflict('Kategorija je izmijenjena ili izbrisana. Osvježi prikaz prije brisanja.')
  if (error) throw new Error('Kategorija nije izbrisana. Sadržaj je sačuvan; pokušaj ponovno.')
}

export async function restoreBackup(snapshot: import('./backup').Backup) {
  const { error } = await supabase!.rpc('restore_empty_backup', { snapshot })
  if (error?.code === 'P0002') throw new Error('Uvoz je moguć samo u prazan prostor.')
  if (error) throw new Error('Uvoz nije potvrđen. Provjeri vezu i osvježi podatke prije ponovnog pokušaja.')
}

export async function snoozeReminder(task: Task, until: string) {
  const { data, error } = await supabase!.from('tasks').update({ snooze_at: until })
    .eq('id', task.id).eq('version', task.version).is('completed_at', null).is('skipped_at', null).select('id').maybeSingle()
  if (error || !data) throw new Error('Odgoda podsjetnika nije potvrđena. Osvježi podatke i pokušaj ponovno.')
}

export async function updatePushDevice(endpoint: string, device?: PushSubscriptionJSON, disable = false): Promise<boolean> {
  const { data, error } = await supabase!.rpc('task_push_device', { endpoint, device, disable })
  if (error) throw new Error('Postavku push obavijesti nije moguće spremiti.')
  return data === true
}
