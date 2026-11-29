import { useState } from 'react'
import { useApp } from '../store'
import { Avatar, Button } from './ui'
import { fmtDate } from '../lib/format'

export function NotesPanel({ k }: { k: string }) {
  const { notes, addNote } = useApp()
  const [t, setT] = useState('')
  const list = notes[k] ?? []
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && t.trim()) { addNote(k, t.trim()); setT('') } }} placeholder="Add an internal note…" className="h-9 min-w-0 flex-1 rounded-lg border border-line px-3 text-[13px] outline-none focus:ring-2 focus:ring-navy/10" />
        <Button size="md" disabled={!t.trim()} onClick={() => { addNote(k, t.trim()); setT('') }}>Add note</Button>
      </div>
      {list.length === 0 && <p className="text-[13px] text-mute">No internal notes yet.</p>}
      {list.map((n) => (
        <div key={n.id} className="flex gap-3 rounded-lg bg-slate-50 p-3"><Avatar name={n.by} size={26} /><div><div className="text-[12px] text-mute"><b className="font-semibold text-ink">{n.by}</b> · {fmtDate(n.date)}</div><p className="mt-0.5 text-[13px]">{n.text}</p></div></div>
      ))}
    </div>
  )
}
