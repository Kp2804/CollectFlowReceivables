import { useState } from 'react'
import { ArrowLeft, Mail, Phone, MapPin } from 'lucide-react'
import { useApp } from '../store'
import type { Customer } from '../data'
import { behaviour, summarize, type Reliability as Rel } from '../lib/stats'
import { dpd, outstandingOf } from '../lib/derive'
import { Badge, Button, Card, CardHeader, Empty, KV, SearchInput, Segmented, TableWrap, Td, Th, Timeline } from '../components/ui'
import type { Tone } from '../lib/derive'
import { InvoiceTable } from '../components/invoice'
import { NotesPanel } from '../components/NotesPanel'
import { PageHeader } from '../components/PageHeader'
import { cx, fmtDate, usd } from '../lib/format'

const relTone: Record<Rel, Tone> = { Excellent: 'green', Good: 'blue', Watch: 'amber', 'At risk': 'red', 'No history': 'slate' }
export const Reliability = ({ r }: { r: Rel }) => {
  const lvl = { Excellent: 4, Good: 3, Watch: 2, 'At risk': 1, 'No history': 0 }[r]
  const col = { Excellent: 'bg-emerald-500', Good: 'bg-sky-500', Watch: 'bg-amber-500', 'At risk': 'bg-red-500', 'No history': 'bg-slate-300' }[r]
  return <span className="inline-flex items-center gap-2"><span className="flex gap-0.5">{[1, 2, 3, 4].map((n) => <i key={n} className={cx('h-3.5 w-1 rounded-sm', n <= lvl ? col : 'bg-slate-200')} />)}</span><span className="text-[12.5px] font-medium">{r}</span></span>
}

export default function Customers() {
  const { route } = useApp()
  return route.id ? <CustomerDetail id={route.id} /> : <CustomerList />
}

function CustomerList() {
  const { customers, invoices, nav } = useApp()
  const [q, setQ] = useState('')
  const [f, setF] = useState<'all' | Rel>('all')
  const rows = customers.map((c) => ({ c, s: summarize(invoices.filter((i) => i.customerId === c.id)), b: behaviour(c, invoices) })).filter((r) => (f === 'all' || r.b.reliability === f) && (r.c.name + r.c.contact + r.c.email).toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <PageHeader title="Customers" sub="Payment behaviour and balances for every general contractor you bill." />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented value={f} onChange={setF} options={[{ value: 'all', label: 'All' }, { value: 'Good', label: 'Good' }, { value: 'Watch', label: 'Watch' }, { value: 'At risk', label: 'At risk' }]} />
        <SearchInput value={q} onChange={setQ} placeholder="Search customers or contacts" className="w-full sm:w-72" />
      </div>
      {rows.length === 0 ? <Card pad={false}><Empty title="No customers match" /></Card> : (
        <TableWrap>
          <thead><tr><Th>Business</Th><Th>Contact</Th><Th>Email</Th><Th>Phone</Th><Th right>Outstanding</Th><Th right>Past due</Th><Th right>Avg. delay</Th><Th right>Open inv.</Th><Th>Reliability</Th></tr></thead>
          <tbody>
            {rows.map(({ c, s, b }) => (
              <tr key={c.id} onClick={() => nav('customers', c.id)} className="cursor-pointer hover:bg-slate-50/80">
                <Td><div className="font-semibold">{c.name}</div><div className="text-[12px] text-mute">{c.city}</div></Td>
                <Td>{c.contact}</Td><Td className="text-ink2">{c.email}</Td><Td className="text-ink2">{c.phone}</Td>
                <Td right className="font-semibold">{usd(s.outstanding)}</Td>
                <Td right className={s.pastDueAmt ? 'font-medium text-red-600' : 'text-mute'}>{usd(s.pastDueAmt)}</Td>
                <Td right>{b.avgDelay === null ? '—' : `${b.avgDelay} days`}</Td><Td right>{s.openCount}</Td><Td><Reliability r={b.reliability} /></Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </div>
  )
}

function CustomerDetail({ id }: { id: string }) {
  const { customers, projects, invoices, nav, setDraft, toast } = useApp()
  const c = customers.find((x) => x.id === id)!
  const mine = invoices.filter((i) => i.customerId === id)
  const open = mine.filter((i) => outstandingOf(i) > 0).sort((a, b) => a.due.localeCompare(b.due))
  const paid = mine.filter((i) => outstandingOf(i) === 0)
  const s = summarize(mine)
  const b = behaviour(c, invoices)
  const projs = projects.filter((p) => p.customerId === id)
  const contacts = mine.flatMap((i) => i.contacts.map((x) => ({ ...x, inv: i.id }))).sort((a, b) => b.date.localeCompare(a.date))
  const promises = mine.filter((i) => i.promise)
  const worst = open.filter((i) => dpd(i) > 0).sort((a, b) => dpd(b) - dpd(a))[0]
  return (
    <div>
      <button onClick={() => nav('customers')} className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-mute hover:text-ink"><ArrowLeft size={15} />All customers</button>
      <PageHeader title={<span className="flex flex-wrap items-center gap-3">{c.name}<Badge tone={relTone[b.reliability]}>{b.reliability}</Badge></span>} sub={<span className="flex flex-wrap items-center gap-x-4 gap-y-1"><span>{c.contact}</span><a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail size={13} />{c.email}</a><span className="inline-flex items-center gap-1"><Phone size={13} />{c.phone}</span><span className="inline-flex items-center gap-1"><MapPin size={13} />{c.city}</span></span>}
        actions={<Button variant="primary" onClick={() => (worst ? setDraft({ invoiceId: worst.id }) : toast('No overdue invoices for this customer', 'info'))}>Draft follow-up</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[['Total outstanding', usd(s.outstanding), ''], ['Past-due balance', usd(s.pastDueAmt), 'text-red-600'], ['Avg. days to pay', b.avgDaysToPay === null ? 'No data' : `${b.avgDaysToPay} days`, ''], ['Invoices paid late', b.pctLate === null ? 'No data' : `${b.pctLate}%`, (b.pctLate ?? 0) > 50 ? 'text-red-600' : ''], ['Avg. payment delay', b.avgDelay === null ? 'No data' : `${b.avgDelay} days`, '']].map(([l, v, cl]) => (
          <Card key={l} className="!p-4"><div className="text-[12.5px] text-mute">{l}</div><div className={cx('mt-1 text-[21px] font-semibold tracking-tight tnum', cl)}>{v}</div></Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Financial overview" />
          <dl className="space-y-3">
            <KV k="Customer since" v={fmtDate(c.since)} /><KV k="Total invoiced" v={usd(s.invoiced)} /><KV k="Total collected" v={usd(s.collected)} /><KV k="Past-due balance" v={usd(s.pastDueAmt)} /><KV k="Open / partially paid / disputed" v={`${s.openCount} / ${s.partialCount} / ${s.disputedCount}`} /><KV k="Retainage held by customer" v={usd(s.retainage)} />
            <div><dt className="mb-1 text-[12px] text-mute">Reliability</dt><dd><Reliability r={b.reliability} /></dd><dd className="mt-1 text-[11.5px] text-mute">Based on {b.paidCount} paid invoice{b.paidCount === 1 ? '' : 's'}</dd></div>
          </dl>
        </Card>
        <Card className="lg:col-span-2" pad={false}>
          <div className="p-5 pb-3"><CardHeader title="Associated projects" /></div>
          <ul className="divide-y divide-line">
            {projs.map((p) => { const ps = summarize(invoices.filter((i) => i.projectId === p.id)); return (
              <li key={p.id}><button onClick={() => nav('projects', p.id)} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-slate-50"><div><div className="text-[13.5px] font-medium">{p.name}</div><div className="text-[12px] text-mute">{p.number} · {p.status}</div></div><div className="text-right"><div className="text-[13.5px] font-semibold tnum">{usd(ps.outstanding)}</div><div className="text-[12px] text-mute">outstanding</div></div></button></li>
            ) })}
          </ul>
        </Card>
      </div>
      <h3 className="mb-3 mt-7 text-[15px] font-semibold">Open invoices ({open.length})</h3>
      {open.length ? <InvoiceTable list={open} hide={['customer']} /> : <Card pad={false}><Empty title="No open invoices" /></Card>}
      <h3 className="mb-3 mt-7 text-[15px] font-semibold">Paid invoices ({paid.length})</h3>
      {paid.length ? <InvoiceTable list={paid} hide={['customer']} /> : <Card pad={false}><Empty title="No paid invoices yet" /></Card>}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><CardHeader title="Follow-up history" /><Timeline items={contacts.slice(0, 8).map((x) => ({ id: x.id, tone: 'blue', title: <>{x.type} · {x.inv}</>, sub: x.summary, date: fmtDate(x.date) }))} /></Card>
        <Card>
          <CardHeader title="Payment promises" />
          {promises.length === 0 ? <p className="text-[13px] text-mute">No promises recorded.</p> : (
            <ul className="space-y-3">{promises.map((i) => <li key={i.id} className="flex items-start justify-between gap-3 text-[13px]"><div><div className="font-medium tnum">{usd(i.promise!.amount)} by {fmtDate(i.promise!.date)}</div><div className="text-[12px] text-mute">{i.id} · {i.promise!.note}</div></div><Badge tone={i.promise!.status === 'Pending' ? 'amber' : i.promise!.status === 'Kept' ? 'green' : 'red'}>{i.promise!.status}</Badge></li>)}</ul>
          )}
        </Card>
      </div>
      <Card className="mt-4"><CardHeader title="Internal notes" /><NotesPanel k={`cus:${c.id}`} /></Card>
    </div>
  )
}
