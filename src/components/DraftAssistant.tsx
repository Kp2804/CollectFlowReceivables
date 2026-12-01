import { useEffect, useState } from 'react'
import { Copy, Pencil, RefreshCw, Send, Check } from 'lucide-react'
import { useApp } from '../store'
import { DRAFT_TYPES, generateDraft, suggestType, type DraftType } from '../lib/drafts'
import { Button, inputCls } from './ui'
import { cx } from '../lib/format'
import { TODAY } from '../lib/format'
import { isDisputed, outstandingOf } from '../lib/derive'

export function DraftAssistant({ invoiceId, onSent }: { invoiceId: string; onSent?: () => void }) {
  const { invoices, customers, projects, toast, logFollowUp } = useApp()
  const inv = invoices.find((i) => i.id === invoiceId)
  const cust = customers.find((c) => c.id === inv?.customerId)
  const proj = projects.find((p) => p.id === inv?.projectId)
  if (!inv || !cust || !proj) return <div className="rounded-xl border border-line p-4 text-[13px] text-mute">Draft unavailable: the invoice, customer or project record is missing.</div>
  return <Assistant invoiceId={invoiceId} onSent={onSent} />
}

function Assistant({ invoiceId, onSent }: { invoiceId: string; onSent?: () => void }) {
  const { invoices, customers, projects, toast, logFollowUp } = useApp()
  const inv = invoices.find((i) => i.id === invoiceId)!
  const cust = customers.find((c) => c.id === inv.customerId)!
  const proj = projects.find((p) => p.id === inv.projectId)!
  const [type, setType] = useState<DraftType>(suggestType(inv))
  const [variant, setVariant] = useState(0)
  const [editing, setEditing] = useState(false)
  const [sent, setSent] = useState(false)
  const gen = () => generateDraft(type, inv, cust, proj, variant)
  const [subject, setSubject] = useState(gen().subject)
  const [body, setBody] = useState(gen().body)
  useEffect(() => { const g = gen(); setSubject(g.subject); setBody(g.body); setEditing(false); setSent(false) }, [type, variant, invoiceId]) // eslint-disable-line

  return (
    <div className="rounded-xl border border-line bg-white">
      <div className="border-b border-line px-4 py-3">
        <h4 className="text-[14px] font-semibold">Draft a follow-up</h4>
        <p className="mt-0.5 text-[12.5px] text-mute">Drafted from {inv.id} and {cust.name}. Review before use. Nothing is sent from this prototype.</p>
      </div>
      <div className="grid gap-1.5 p-3 sm:grid-cols-2">
        {DRAFT_TYPES.map((t) => (
          <button key={t.value} onClick={() => setType(t.value)} className={cx('rounded-lg border px-3 py-2 text-left', type === t.value ? 'border-navy bg-slate-50 ring-1 ring-navy' : 'border-line hover:bg-slate-50')}>
            <div className="text-[13px] font-medium">{t.label}</div>
            <div className="text-[12px] leading-snug text-mute">{t.hint}</div>
          </button>
        ))}
      </div>
      <div className="space-y-2 border-t border-line p-4">
        {isDisputed(inv) && type !== 'dispute' && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">This invoice has an open dispute. A standard payment reminder may be inappropriate; consider “Dispute clarification”.</p>}
        <div className="flex items-center gap-2 text-[12.5px] text-mute"><span className="w-12">To</span><span className="rounded-md bg-slate-100 px-2 py-0.5 text-ink">{cust.contact} &lt;{cust.email}&gt;</span></div>
        <div className="flex items-center gap-2 text-[12.5px] text-mute"><span className="w-12">Subject</span>{editing ? <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} /> : <span className="font-medium text-ink">{subject}</span>}</div>
        {editing ? (
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={13} className="w-full rounded-lg border border-line p-3 text-[13px] leading-relaxed outline-none focus:ring-2 focus:ring-navy/10" />
        ) : (
          <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3.5 font-sans text-[13px] leading-relaxed text-ink">{body}</pre>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => setVariant((v) => v + 1)}>Regenerate</Button>
          <Button size="sm" icon={editing ? <Check size={14} /> : <Pencil size={14} />} onClick={() => setEditing((e) => !e)}>{editing ? 'Done editing' : 'Edit draft'}</Button>
          <Button size="sm" icon={<Copy size={14} />} onClick={() => { navigator.clipboard?.writeText(`Subject: ${subject}\n\n${body}`).catch(() => {}); toast('Draft copied to clipboard') }}>Copy draft</Button>
          <div className="flex-1" />
          <Button size="sm" variant="primary" disabled={sent || outstandingOf(inv) <= 0} icon={<Send size={14} />} onClick={() => {
            setSent(true)
            logFollowUp(invoiceId, 'Email', `${DRAFT_TYPES.find((t) => t.value === type)!.label} drafted and marked as sent (prototype: no email delivered).`, 'Email sent')
            onSent?.()
          }}>{sent ? 'Marked as sent' : 'Mark as sent'}</Button>
        </div>
        <p className="text-[11.5px] text-faint">Prototype only: “Mark as sent” records the contact in {TODAY} history. No email is delivered.</p>
      </div>
    </div>
  )
}
