import { useState } from 'react'
import { CalendarPlus, X, CreditCard, PhoneCall, FileText, RefreshCw, Plus, ExternalLink } from 'lucide-react'
import { useApp } from '../store'
import type { Invoice } from '../data'
import { TEAM } from '../data'
import { dpd, isDisputed, nextActionOf, outstandingOf, paidOf, retStatusOf, statusOf, toneOf, validatePayment, STATUSES, type Status } from '../lib/derive'
import { TODAY, addDays, cx, fmtDate, shortDate, usd } from '../lib/format'
import { Badge, Button, Drawer, Empty, Field, KV, Modal, Select, SectionTitle, TableWrap, Td, Th, Timeline, inputCls } from './ui'
import { DraftAssistant } from './DraftAssistant'
import { NotesPanel } from './NotesPanel'

export const StatusBadge = ({ inv }: { inv: Invoice }) => { const s = statusOf(inv); return <Badge tone={toneOf(s)}>{s}</Badge> }

export function InvoiceTable({ list, hide = [] }: { list: Invoice[]; hide?: string[] }) {
  const { setOpenInvoice, customers, projects } = useApp()
  const cn = (id: string) => customers.find((c) => c.id === id)?.name ?? 'Unknown customer'
  const pn = (id: string) => projects.find((p) => p.id === id)?.name ?? 'Unknown project'
  const show = (k: string) => !hide.includes(k)
  return (
    <TableWrap>
      <thead><tr>
        <Th>Invoice</Th>{show('customer') && <Th>Customer</Th>}{show('project') && <Th>Project</Th>}<Th>Invoice date</Th><Th>Due date</Th>
        <Th right>Amount</Th><Th right>Paid</Th><Th right>Outstanding</Th><Th right>Retainage</Th><Th>Status</Th><Th>Next action</Th>
      </tr></thead>
      <tbody>
        {list.map((i) => {
          const d = dpd(i)
          return (
            <tr key={i.id} onClick={() => setOpenInvoice(i.id)} className="group cursor-pointer hover:bg-slate-50/80">
              <Td className="font-medium text-ink">{i.id}</Td>
              {show('customer') && <Td>{cn(i.customerId)}</Td>}
              {show('project') && <Td className="text-ink2">{pn(i.projectId)}</Td>}
              <Td className="text-ink2">{shortDate(i.date)}</Td>
              <Td><span className={d > 0 ? 'font-medium text-red-600' : 'text-ink2'}>{shortDate(i.due)}</span>{d > 0 && <span className="ml-1.5 text-[12px] text-red-600">{d}d</span>}</Td>
              <Td right>{usd(i.amount)}</Td>
              <Td right className="text-ink2">{paidOf(i) ? usd(paidOf(i)) : '—'}</Td>
              <Td right className="font-semibold">{usd(outstandingOf(i))}</Td>
              <Td right className="text-ink2">{i.retainage ? usd(i.retainage) : '—'}</Td>
              <Td><div className="flex items-center gap-2"><StatusBadge inv={i} />{d > 0 && statusOf(i) !== 'Overdue' && <span className="text-[11.5px] font-medium text-red-600">{d}d past due</span>}</div></Td>
              <Td className="text-ink2">{nextActionOf(i)}</Td>
            </tr>
          )
        })}
      </tbody>
    </TableWrap>
  )
}

export function InvoiceDrawer() {
  const { openInvoice, setOpenInvoice, invoices, customers, projects, nav, setDraft, setOwner, setPromiseStatus } = useApp()
  const [modal, setModal] = useState<null | 'pay' | 'log' | 'status' | 'promise'>(null)
  const { setScheduleFor } = useApp()
  const inv = invoices.find((i) => i.id === openInvoice)
  const close = () => { setOpenInvoice(null); setModal(null) }
  if (!inv) return <Drawer open={false} onClose={close}>{null}</Drawer>
  const cust = customers.find((c) => c.id === inv.customerId)
  const proj = projects.find((p) => p.id === inv.projectId)
  if (!cust || !proj) return <Drawer open onClose={close}><div className="p-6"><Empty title="This invoice references a missing customer or project" sub={inv.id} /></div></Drawer>
  const paid = paidOf(inv), out = outstandingOf(inv), d = dpd(inv)
  return (
    <>
      <Drawer open onClose={close}>
        <div className="flex items-start justify-between border-b border-line px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5"><h2 className="text-[18px] font-semibold tracking-tight">{inv.id}</h2><StatusBadge inv={inv} /></div>
            <p className="mt-1 text-[13px] text-mute">
              <button className="font-medium text-ink2 hover:underline" onClick={() => nav('customers', cust.id)}>{cust.name}</button> · <button className="hover:underline" onClick={() => nav('projects', proj.id)}>{proj.name}</button>
            </p>
          </div>
          <button onClick={close} aria-label="Close" className="rounded-md p-1 text-mute hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-line bg-slate-50/60 px-6 py-3">
          <Button size="sm" variant="primary" icon={<CreditCard size={14} />} disabled={out <= 0} onClick={() => setModal('pay')}>Record payment</Button>
          <Button size="sm" icon={<PhoneCall size={14} />} onClick={() => setModal('log')}>Log follow-up</Button>
          <Button size="sm" icon={<FileText size={14} />} onClick={() => setDraft({ invoiceId: inv.id })}>Create reminder draft</Button>
          <Button size="sm" icon={<CalendarPlus size={14} />} disabled={out <= 0} onClick={() => setScheduleFor({ invoiceId: inv.id })}>Schedule follow-up</Button>
          <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => setModal('status')}>Update status</Button>
        </div>
        <div className="flex-1 overflow-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-line p-4 sm:grid-cols-4">
            <KV k="Invoice amount" v={usd(inv.amount)} />
            <KV k="Payments received" v={<span className="text-emerald-700">{usd(paid)}</span>} />
            <KV k="Retainage held" v={inv.retainage ? usd(inv.retState === 'Released' ? 0 : inv.retainage) : '—'} />
            <KV k="Outstanding" v={<span className={d > 0 ? 'text-red-600' : ''}>{usd(out)}</span>} />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <KV k="Invoice date" v={fmtDate(inv.date)} />
            <KV k="Due date" v={<span className={d > 0 ? 'text-red-600' : ''}>{fmtDate(inv.due)}</span>} />
            <KV k="Payment terms" v={inv.terms} />
            <KV k="Days past due" v={d > 0 ? `${d} days` : '—'} />
          </dl>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line p-3.5">
              <div className="text-[12px] text-mute">Responsible person</div>
              <div className="mt-1.5"><Select value={inv.owner} onChange={(v) => setOwner(inv.id, v)} options={TEAM.map((t) => ({ value: t, label: t }))} className="w-full justify-between" width="w-full" /></div>
            </div>
            <div className="rounded-xl border border-line p-3.5">
              <div className="text-[12px] text-mute">Next action</div>
              <div className="mt-1 text-[14px] font-semibold">{nextActionOf(inv)}</div>
            </div>
          </div>

          <SectionTitle action={<Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => setModal('promise')}>{inv.promise ? 'Update' : 'Add'}</Button>}>Payment promise</SectionTitle>
          {inv.promise ? (
            <div className="rounded-xl border border-line p-3.5">
              <div className="flex items-center justify-between"><div className="text-[14px] font-semibold tnum">{usd(inv.promise.amount)} by {fmtDate(inv.promise.date)}</div><Badge tone={inv.promise.status === 'Pending' ? 'amber' : inv.promise.status === 'Kept' ? 'green' : 'red'}>{inv.promise.status}</Badge></div>
              <p className="mt-1 text-[13px] text-mute">{inv.promise.note}</p>
              {inv.promise.status === 'Pending' && <div className="mt-3 flex gap-2"><Button size="sm" onClick={() => setPromiseStatus(inv.id, 'Kept')}>Mark kept</Button><Button size="sm" variant="danger" onClick={() => setPromiseStatus(inv.id, 'Broken')}>Mark broken</Button></div>}
            </div>
          ) : <p className="text-[13px] text-mute">No payment promise on file.</p>}

          <SectionTitle>Dispute details</SectionTitle>
          {inv.dispute ? (
            <div className={cx('rounded-xl border p-3.5', isDisputed(inv) ? 'border-violet-200 bg-violet-50/50' : 'border-line')}>
              <div className="flex items-center justify-between"><div className="text-[13.5px] font-semibold">{usd(inv.dispute.amountDisputed)} in question</div><Badge tone={inv.dispute.status === 'Resolved' ? 'green' : 'purple'}>{inv.dispute.status}</Badge></div>
              <p className="mt-1 text-[13px] text-ink2">{inv.dispute.reason}</p>
              <p className="mt-1.5 text-[12px] text-mute">Opened {fmtDate(inv.dispute.openedOn)} · Owner {inv.dispute.owner}</p>
            </div>
          ) : <p className="text-[13px] text-mute">No dispute on this invoice.</p>}

          <SectionTitle>Payment history</SectionTitle>
          <Timeline items={[...inv.payments].sort((a, b) => b.date.localeCompare(a.date)).map((p) => ({ id: p.id, tone: 'green', title: `${usd(p.amount, { cents: true })} received`, sub: `${p.method} · ${p.ref}`, date: fmtDate(p.date) }))} />

          <SectionTitle>Follow-up history</SectionTitle>
          <Timeline items={[...inv.contacts].sort((a, b) => b.date.localeCompare(a.date)).map((c) => ({ id: c.id, tone: 'blue', title: <>{c.type}{c.outcome && <span className="ml-2 font-normal text-mute">· {c.outcome}</span>}</>, sub: <>{c.summary} <span className="text-faint">— {c.by}</span></>, date: fmtDate(c.date) }))} />

          <SectionTitle>Internal notes</SectionTitle>
          <NotesPanel k={`inv:${inv.id}`} />
          {inv.retainage > 0 && <p className="mt-5 text-[12.5px] text-mute">Retainage {usd(inv.retainage)} · {retStatusOf(inv)} · expected release {fmtDate(inv.retRelease)} <button className="ml-1 inline-flex items-center gap-1 font-medium text-ink2 hover:underline" onClick={() => nav('retainage')}>View <ExternalLink size={12} /></button></p>}
        </div>
      </Drawer>
      {modal === 'pay' && <PaymentModal inv={inv} open onClose={() => setModal(null)} />}
      {modal === 'log' && <LogModal inv={inv} open onClose={() => setModal(null)} />}
      {modal === 'status' && <StatusModal inv={inv} open onClose={() => setModal(null)} />}
      {modal === 'promise' && <PromiseModal inv={inv} open onClose={() => setModal(null)} />}
    </>
  )
}

function PaymentModal({ inv, open, onClose }: { inv: Invoice; open: boolean; onClose: () => void }) {
  const { recordPayment } = useApp()
  const out = outstandingOf(inv)
  const [amt, setAmt] = useState(String(out)), [method, setMethod] = useState('ACH'), [ref, setRef] = useState(''), [date, setDate] = useState(TODAY)
  const n = Number(amt)
  const err = validatePayment(inv, n, date, method, ref)
  return (
    <Modal open={open} onClose={onClose} title="Record payment" sub={`${inv.id} · Collectible balance ${usd(out, { cents: true })}${inv.retainage && inv.retState !== 'Released' ? ` · ${usd(inv.retainage)} retainage held separately` : ''}`} width="max-w-md"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!!err} onClick={() => { if (recordPayment(inv.id, n, method, ref, date)) onClose() }}>Record payment</Button></>}>
      <div className="space-y-4">
        <Field label="Amount received (USD)" hint={err || (n < out && n > 0 ? `Remaining after this payment: ${usd(out - n, { cents: true })}` : 'Simulated: no money moves in this prototype.')}><input className={cx(inputCls, err && 'border-red-300')} value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" aria-invalid={!!err} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Payment date"><input type="date" className={inputCls} value={date} min={inv.date} max={TODAY} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Method"><select className={inputCls} value={method} onChange={(e) => setMethod(e.target.value)}>{['ACH', 'Check', 'Wire', 'Credit card'].map((m) => <option key={m}>{m}</option>)}</select></Field>
        </div>
        <Field label="Reference"><input className={inputCls} placeholder="e.g. ACH-88214 or check number" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}
function LogModal({ inv, open, onClose }: { inv: Invoice; open: boolean; onClose: () => void }) {
  const { logFollowUp } = useApp()
  const [type, setType] = useState<'Email' | 'Call' | 'Text' | 'Meeting'>('Call'), [sum, setSum] = useState(''), [outcome, setOutcome] = useState('No answer'), [next, setNext] = useState(addDays(TODAY, 3))
  return (
    <Modal open={open} onClose={onClose} title="Log follow-up" sub={inv.id} width="max-w-md"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!sum.trim()} onClick={() => { logFollowUp(inv.id, type, sum.trim(), outcome, next || undefined); setSum(''); onClose() }}>Save follow-up</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contact type"><select className={inputCls} value={type} onChange={(e) => setType(e.target.value as any)}>{['Call', 'Email', 'Text', 'Meeting'].map((m) => <option key={m}>{m}</option>)}</select></Field>
          <Field label="Outcome"><select className={inputCls} value={outcome} onChange={(e) => setOutcome(e.target.value)}>{['No answer', 'Promise to pay', 'Awaiting reply', 'Payment in process', 'Dispute raised', 'Resolved'].map((m) => <option key={m}>{m}</option>)}</select></Field>
        </div>
        <Field label="Summary"><textarea className="w-full rounded-lg border border-line p-3 text-[13.5px] outline-none focus:ring-2 focus:ring-navy/10" rows={4} placeholder="What was discussed?" value={sum} onChange={(e) => setSum(e.target.value)} /></Field>
        <Field label="Schedule next follow-up" hint="Leave empty to skip."><input type="date" className={inputCls} value={next} min={TODAY} onChange={(e) => setNext(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}
function StatusModal({ inv, open, onClose }: { inv: Invoice; open: boolean; onClose: () => void }) {
  const { updateStatus } = useApp()
  const [s, setS] = useState<Status>(statusOf(inv)), [reason, setReason] = useState('')
  return (
    <Modal open={open} onClose={onClose} title="Update status" sub={`${inv.id} · currently ${statusOf(inv)}`} width="max-w-md"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { updateStatus(inv.id, s, reason); onClose() }}>Apply</Button></>}>
      <div className="space-y-4">
        <Select value={s} onChange={setS} options={STATUSES.map((x) => ({ value: x, label: x }))} className="w-full justify-between" width="w-full" />
        {s === 'Disputed' && <Field label="Dispute reason"><textarea rows={3} className="w-full rounded-lg border border-line p-3 text-[13.5px] outline-none" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
        <p className="text-[12.5px] text-mute">Status is derived from balances and dates. “Disputed” opens a dispute; “Paid” records a payment for the full outstanding balance; other choices resolve any open dispute.</p>
      </div>
    </Modal>
  )
}
function PromiseModal({ inv, open, onClose }: { inv: Invoice; open: boolean; onClose: () => void }) {
  const { setPromise } = useApp()
  const [date, setDate] = useState(inv.promise?.date ?? addDays(TODAY, 7)), [amt, setAmt] = useState(String(inv.promise?.amount ?? outstandingOf(inv))), [note, setNote] = useState(inv.promise?.note ?? '')
  return (
    <Modal open={open} onClose={onClose} title="Payment promise" sub={inv.id} width="max-w-md"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!Number(amt)} onClick={() => { setPromise(inv.id, date, Number(amt), note); onClose() }}>Save promise</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3"><Field label="Promised date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field><Field label="Amount"><input className={inputCls} value={amt} onChange={(e) => setAmt(e.target.value.replace(/\D/g, ''))} /></Field></div>
        <Field label="Note"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Who committed, and how?" /></Field>
      </div>
    </Modal>
  )
}

export function DraftModal() {
  const { draft, setDraft, invoices } = useApp()
  const inv = invoices.find((i) => i.id === draft?.invoiceId)
  return (
    <Modal open={!!inv} onClose={() => setDraft(null)} title="Create reminder draft" sub={inv?.id} width="max-w-2xl">
      {inv && <DraftAssistant invoiceId={inv.id} onSent={() => setDraft(null)} />}
    </Modal>
  )
}
export { TableWrap }

export function ScheduleModal() {
  const { scheduleFor, setScheduleFor, invoices, scheduleFollowup, customers } = useApp()
  const open = invoices.filter((i) => outstandingOf(i) > 0)
  const [id, setId] = useState(scheduleFor?.invoiceId ?? open[0]?.id ?? '')
  const [date, setDate] = useState(addDays(TODAY, 2)), [ch, setCh] = useState<'Email' | 'Call' | 'Text'>('Email'), [action, setAction] = useState('')
  if (!scheduleFor) return null
  const inv = invoices.find((i) => i.id === id)
  const err = !inv ? 'Choose an invoice with an open balance.' : date < TODAY ? 'Choose today or a future date.' : date < inv.date ? 'Date precedes the invoice date.' : ''
  const close = () => setScheduleFor(null)
  return (
    <Modal open onClose={close} title="Schedule follow-up" sub="Creates an open follow-up on the Follow-ups screen" width="max-w-md"
      footer={<><span className="mr-auto text-[12.5px] text-red-600">{err}</span><Button onClick={close}>Cancel</Button><Button variant="primary" disabled={!!err} onClick={() => { if (scheduleFollowup(id, date, ch, action)) close() }}>Schedule</Button></>}>
      <div className="space-y-4">
        <Field label="Invoice"><select className={inputCls} value={id} disabled={!!scheduleFor.invoiceId} onChange={(e) => setId(e.target.value)}>{(scheduleFor.invoiceId ? invoices.filter((i) => i.id === scheduleFor.invoiceId) : open).map((i) => <option key={i.id} value={i.id}>{i.id} · {customers.find((c) => c.id === i.customerId)?.name ?? 'Unknown'} · {usd(outstandingOf(i))}</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><input type="date" className={inputCls} value={date} min={TODAY} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Channel"><select className={inputCls} value={ch} onChange={(e) => setCh(e.target.value as any)}>{['Email', 'Call', 'Text'].map((m) => <option key={m}>{m}</option>)}</select></Field>
        </div>
        <Field label="Planned action"><input className={inputCls} value={action} onChange={(e) => setAction(e.target.value)} placeholder="e.g. Confirm payment status" /></Field>
      </div>
    </Modal>
  )
}
