import { describe, expect, it } from 'vitest'
import { backupFile, parseBackup } from './backup'
import { syncDemo } from './content'
import { isTodayTask, upcomingDate, type Data, type Task } from './domain'
import { nextDates, recurrenceError } from './recurrence'
import { needsBackup, saveToFolder } from './deviceStorage'

const weekly: Task = {
  id: crypto.randomUUID(), title: 'Primjer', categoryId: null, plannedDate:'2026-12-21', dueDate:'2026-12-23',
  completedAt: null, pinned:true, version: 3, deferredUntil:'2026-12-22',
  recurrence:{frequency:'weekly',weekdays:[1,4],plannedDay:21,dueDay:23},
}
const data: Data = { categories:[], tasks:[weekly], notes:[] }

describe('odgoda, preskakanje i tjedni raspored', () => {
  it('čuva rok i izvorni raspored te preskakanje ne označava kao dovršeno', () => {
    expect(isTodayTask(weekly,'2026-12-21')).toBe(false)
    expect(isTodayTask({...weekly,deferredUntil:'2027-01-01'},'2026-12-23')).toBe(true)
    expect(upcomingDate(weekly,'2026-12-21','2026-12-28')).toBe('2026-12-22')
    const result = syncDemo(data,'task',{...weekly,skippedAt:new Date().toISOString()})
    const original = result.tasks.find(t=>t.id===weekly.id)!
    const next = result.tasks.find(t=>t.id!==weekly.id)!
    expect(original).toMatchObject({completedAt:null,recurrence:null})
    expect(isTodayTask(original,'2026-12-25')).toBe(false)
    expect(next).toMatchObject({plannedDate:'2026-12-24',dueDate:'2026-12-26',deferredUntil:null,skippedAt:null})
    expect(nextDates(next)).toMatchObject({plannedDate:'2026-12-28',dueDate:'2026-12-30'})
    const restored = parseBackup(backupFile(result))
    expect(restored.tasks.find(t=>t.id===weekly.id)?.skippedAt).toBe(original.skippedAt)
    expect(restored.tasks.find(t=>t.id===next.id)?.recurrence).toEqual(next.recurrence)
  })
  it('odbija nevaljane dane i čuva tjedni termin samo s rokom', () => {
    for (const weekdays of [[],[0],[1,1],[9],[1.5]]) {
      expect(recurrenceError({...weekly,recurrence:{...weekly.recurrence!,weekdays}})).toBeTruthy()
    }
    expect(nextDates({...weekly,plannedDate:null,recurrence:{...weekly.recurrence!,plannedDay:null}})?.dueDate).toBe('2026-12-24')
  })
})

describe('kopije',()=>{
  it('preuzima isti provjereni format i za velike dokumente',()=>{
    const notes = Array.from({length:64},()=>({id:crypto.randomUUID(),title:'Primjer',kind:'note' as const,pinned:false,archivedAt:null,categoryId:null,version:1,body:{type:'doc',content:Array.from({length:1024},()=>({type:'paragraph',content:[{type:'text',text:'redak'}]}))}}))
    const json = backupFile({...data,notes})
    expect(JSON.stringify(JSON.parse(json),null,2).length).toBeGreaterThan(10*1024*1024)
    expect(parseBackup(json).notes).toHaveLength(64)
  })
  it('provjerava tjedni razmak, sadržaj zapisa i ne prepisuje postojeće datoteke',async()=>{
    expect(needsBackup('2026-12-01',Date.parse('2026-12-07'))).toBe(false)
    expect(needsBackup('2026-12-01',Date.parse('2026-12-08'))).toBe(true)
    let file = ''
    const folder = {getFileHandle:async()=>({
      getFile:async()=>({size:file.length,text:async()=>file}),
      createWritable:async()=>({write:async(value:string)=>{file=value},close:async()=>{}}),
    })} as unknown as FileSystemDirectoryHandle
    const saved = await saveToFolder(folder,data)
    expect(parseBackup(file).exportedAt).toBe(saved)
    await expect(saveToFolder(folder,data)).rejects.toThrow('postoji')
  })
})
