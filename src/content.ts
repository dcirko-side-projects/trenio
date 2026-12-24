import type { JSONContent } from '@tiptap/react'
import type { Data, Note, Task } from './domain'
import { archivedAt } from './domain.ts'
import { nextDates } from './recurrence.ts'

export function contentText(node: JSONContent): string {
  if (node.type === 'text') return node.text ?? ''
  if (node.type === 'hardBreak') return '\n'
  return (node.content ?? []).map(contentText).join(['paragraph', 'heading', 'codeBlock'].includes(node.type ?? '') ? '' : ' ')
}

export function checklistItems(body: JSONContent): { node: JSONContent; path: number[] }[] {
  const items: { node: JSONContent; path: number[] }[] = []
  const visit = (node: JSONContent, path: number[]) => {
    if (node.type === 'taskItem') items.push({ node, path })
    node.content?.forEach((child, index) => visit(child, [...path, index]))
  }
  visit(body, [])
  return items
}

export function linkedTaskChanges(body: JSONContent, tasks: Task[]) {
  const states = new Map<string, boolean>()
  for (const { node } of checklistItems(body)) {
    if (node.attrs?.taskId) states.set(node.attrs.taskId, Boolean(node.attrs.checked))
  }
  return tasks.filter(task => states.has(task.id) && states.get(task.id) !== Boolean(task.completedAt))
}

export function changeNode(body: JSONContent, path: number[], change: (node: JSONContent) => void): JSONContent {
  const next = structuredClone(body)
  let node = next
  for (const index of path) node = node.content![index]
  change(node)
  return next
}

function saveDemoTask(tasks: Task[], task: Task) {
  const saved = { ...task, version: task.version + 1 }
  if (saved.completedAt) saved.skippedAt = null
  const rows = tasks.filter(row => row.id !== task.id)
  if (archivedAt(task) && task.recurrence && tasks.some(row => row.id === task.id && !archivedAt(row))) {
    const dates = nextDates(task)
    if (dates) {
      rows.push({ ...task, ...dates, id: crypto.randomUUID(), completedAt: null, skippedAt: null, deferredUntil: null, remindAt: null, snoozeAt: null, version: 1 })
      saved.recurrence = null
    }
  }
  if (archivedAt(saved)) { saved.remindAt = null; saved.snoozeAt = null }
  return [...rows, saved]
}

export function syncDemo(data: Data, kind: 'task' | 'note', item: Task | Note): Data {
  const next = structuredClone(data)
  if (kind === 'task') {
    const task = item as Task
    next.tasks = saveDemoTask(next.tasks, task)
    next.notes = next.notes.map(note => {
      let changed = false
      let body = note.body
      for (const step of checklistItems(body)) if (step.node.attrs?.taskId === task.id && Boolean(step.node.attrs.checked) !== Boolean(task.completedAt)) {
        body = changeNode(body, step.path, node => { node.attrs = { ...node.attrs, checked: Boolean(task.completedAt) } })
        changed = true
      }
      return changed ? { ...note, body, version: note.version + 1 } : note
    })
  } else {
    const note = item as Note
    next.notes = next.notes.filter(row => row.id !== note.id).concat({ ...note, version: note.version + 1 })
    for (const { node } of checklistItems(note.body)) {
      const task = next.tasks.find(row => row.id === node.attrs?.taskId)
      if (task && Boolean(task.completedAt) !== Boolean(node.attrs?.checked)) {
        next.tasks = saveDemoTask(next.tasks, { ...task, completedAt: node.attrs?.checked ? new Date().toISOString() : null })
      }
    }
  }
  return next
}

export function unlinkTask(body: JSONContent, id: string): JSONContent {
  let next = body
  for (const step of checklistItems(body)) if (step.node.attrs?.taskId === id) next = changeNode(next, step.path, node => { node.attrs = { ...node.attrs, taskId: null } })
  return next
}

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('hr').replaceAll('đ', 'd')
export function matchesSearch(query: string, ...values: string[]): boolean {
  const haystack = normalize(values.join(' '))
  return normalize(query).trim().split(/\s+/).filter(Boolean).every(word => haystack.includes(word))
}
