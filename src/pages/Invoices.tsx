import { useMemo, useState } from 'react'
import { Plus, Upload, X } from 'lucide-react'
import { useApp } from '../store'
import { BUCKETS, STATUSES, bucketOf, dpd, isStale, outstandingOf, statusOf, type Status } from '../lib/derive'
import { Button, Card, Empty, SearchInput, Select } from '../components/ui'
import { InvoiceTable } from '../components/invoice'
import { PageHeader } from '../components/PageHeader'
import { addDays, daysBetween, fmtDate, usd } from '../lib/format'
import { todayISO } from '../lib/dates'

export default function Invoices() {
  const { invoices, customers, projects, range, route, nav, setImportOpen, setAddOpen } = useApp()
  const TODAY = todayISO()
  const p = route.params
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<string>(p.status ?? 'all')
  const [cust, setCust] = useState('all')
  const [proj, setProj] = useState('all')
  const [due, setDue] = useState<string>(p.due ?? 'all')
  const [stale, setStale] = useState(!!p.stale)
  const [bucket, setBucket] = useState<number | null>(p.bucket ?? null)

  const inRange = invoices.filter((i) => i.date >= range.from && i.date <= TODAY)
  const metrics = {
    total: inRange.length,
    open: inRange.filter((i) => outstandingOf(i) > 0),
    overdue: inRange.filter((i) => dpd(i) > 0),
    partial: inRange.filter((i) => statusOf(i) === 'Partially paid'),
  }
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return inRange.filter((i) => {
      const c = customers.find((x) => x.id === i.customerId)!, pr = projects.find((x) => x.id === i.projectId)!
      if (s && !(i.id + c.name + pr.name).toLowerCase().includes(s)) return false
      if (status !== 'all' && statusOf(i) !== status) return false
      if (cust !== 'all' && i.customerId !== cust) return false
      if (proj !== 'all' && i.projectId !== proj) return false
      if (stale && !isStale(i)) return false
      if (bucket !== null && (outstandingOf(i) === 0 || bucketOf(i) !== bucket)) return false
      const out = outstandingOf(i)
      if (due === 'past' && !(out > 0 && dpd(i) > 0)) return false
      if (due === 'notdue' && !(out > 0 && dpd(i) === 0)) return false
      if (due === 'week' && !(out > 0 && daysBetween(TODAY, i.due) >= 0 && i.due <= addDays(TODAY, 7))) return false
      if (due === 'month' && !(out > 0 && daysBetween(TODAY, i.due) >= 0 && i.due <= addDays(TODAY, 30))) return false
      if (due === 'later' && !(out > 0 && i.due > addDays(TODAY, 30))) return false
      return true
    }).sort((a, b) => (outstandingOf(a) > 0 ? 0 : 1) - (outstandingOf(b) > 0 ? 0 : 1) || a.due.localeCompare(b.due))
  }, [inRange, q, status, cust, proj, due, stale, bucket, customers, projects])
  const filtered = status !== 'all' || cust !== 'all' || proj !== 'all' || due !== 'all' || stale || bucket !== null || q
  const reset = () => { setQ(''); setStatus('all'); setCust('all'); setProj('all'); setDue('all'); setStale(false); setBucket(null) }
  const sum = list.reduce((s, i) => s + outstandingOf(i), 0)

  const M = ({ l, v, s }: { l: string; v: string | number; s: string }) => <Card className="!p-4"><div className="text-[12.5px] text-mute">{l}</div><div className="mt-1 text-[24px] font-semibold tracking-tight tnum">{v}</div><div className="mt-0.5 text-[12.5px] text-mute">{s}</div></Card>
  return (
    <div>
      <PageHeader title="Invoices" sub={`${range.label} · ${range.key === 'all' ? 'all invoice dates' : 'invoices dated on or after ' + fmtDate(range.from)}`} actions={<>
        <Button icon={<Upload size={15} />} onClick={() => setImportOpen(true)}>Import CSV</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAddOpen(true)}>Add invoice</Button>
      </>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <M l="Total invoices" v={metrics.total} s={usd(inRange.reduce((s, i) => s + i.amount, 0), { compact: true }) + ' billed'} />
        <M l="Open invoices" v={metrics.open.length} s={usd(metrics.open.reduce((s, i) => s + outstandingOf(i), 0)) + ' outstanding'} />
        <M l="Past-due invoices" v={metrics.overdue.length} s={usd(metrics.overdue.reduce((s, i) => s + outstandingOf(i), 0)) + ' past due (any status)'} />
        <M l="Partially paid" v={metrics.partial.length} s={usd(metrics.partial.reduce((s, i) => s + outstandingOf(i), 0)) + ' remaining'} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search invoice, customer or project" className="w-full sm:w-72" />
        <Select value={status} onChange={setStatus} label="Status" options={[{ value: 'all', label: 'All' }, ...STATUSES.map((s: Status) => ({ value: s, label: s }))]} />
        <Select value={cust} onChange={setCust} label="Customer" options={[{ value: 'all', label: 'All' }, ...customers.map((c) => ({ value: c.id, label: c.name }))]} width="w-72" />
        <Select value={proj} onChange={setProj} label="Project" options={[{ value: 'all', label: 'All' }, ...projects.map((c) => ({ value: c.id, label: c.name }))]} width="w-72" />
        <Select value={due} onChange={setDue} label="Due" options={[{ value: 'all', label: 'Any time' }, { value: 'past', label: 'Past due' }, { value: 'notdue', label: 'Not yet due' }, { value: 'week', label: 'Next 7 days' }, { value: 'month', label: 'Next 30 days' }, { value: 'later', label: 'More than 30 days out' }]} />
      </div>
      {(stale || bucket !== null) && (
        <div className="mb-3 flex flex-wrap gap-2">
          {stale && <button onClick={() => setStale(false)} className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[12.5px] font-medium text-red-700">Overdue, no follow-up in 14 days <X size={12} /></button>}
          {bucket !== null && <button onClick={() => setBucket(null)} className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[12.5px] font-medium text-amber-800">Aging: {['Current', '1–30', '31–60', '61–90', '90+'][bucket]} days <X size={12} /></button>}
        </div>
      )}
      {list.length ? <InvoiceTable list={list} /> : <Card pad={false}><Empty title="No invoices match these filters" sub="Try clearing a filter or widening the date range." /></Card>}
      <div className="mt-3 flex items-center justify-between text-[12.5px] text-mute">
        <span>{list.length} of {inRange.length} invoices · {usd(sum)} outstanding</span>
        {filtered && <button className="font-medium text-ink2 hover:underline" onClick={reset}>Clear all filters</button>}
      </div>
    </div>
  )
}
