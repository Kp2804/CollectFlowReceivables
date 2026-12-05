import { useState } from 'react'
import { ArrowLeft, Mail, Phone, MapPin, CalendarDays, HardHat } from 'lucide-react'
import { useApp, useDemoSetting } from '../store'
import { behaviour, summarize } from '../lib/stats'
import { dpd, retStatusOf } from '../lib/derive'
import { Badge, Button, Card, CardHeader, Empty, KV, Progress, SearchInput, Segmented, TableWrap, Td, Th } from '../components/ui'
import { InvoiceTable } from '../components/invoice'
import { NotesPanel } from '../components/NotesPanel'
import { PageHeader } from '../components/PageHeader'
import { daysBetween, fmtDate, shortDate, TODAY, usd } from '../lib/format'

export default function Projects() {
  const { route } = useApp()
  return route.id ? <ProjectDetail id={route.id} /> : <ProjectList />
}

function ProjectList() {
  const { projects, customers, invoices, nav } = useApp()
  const [f, setF] = useState<'all' | 'Active' | 'Completed' | 'Overdue'>('all')
  const [q, setQ] = useState('')
  const rows = projects.map((p) => ({ p, c: customers.find((c) => c.id === p.customerId)!, s: summarize(invoices.filter((i) => i.projectId === p.id)) }))
  const list = rows.filter((r) => (f === 'all' || (f === 'Overdue' ? r.s.overdueCount > 0 : r.p.status === f)) && (r.p.name + r.p.number + r.c.name).toLowerCase().includes(q.toLowerCase()))
  const tot = summarize(invoices)
  return (
    <div>
      <PageHeader title="Projects" sub="Receivables by job: what’s been billed, collected, held and still owed." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[['Active projects', projects.filter((p) => p.status === 'Active').length + ''], ['Total invoiced', usd(tot.invoiced)], ['Outstanding', usd(tot.outstanding)], ['Past due', usd(tot.pastDueAmt)], ['Retainage held', usd(tot.retainage)]].map(([l, v]) => (
          <Card key={l} className="!p-4"><div className="text-[12.5px] text-mute">{l}</div><div className="mt-1 text-[22px] font-semibold tracking-tight tnum">{v}</div></Card>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented value={f} onChange={setF} options={[{ value: 'all', label: 'All' }, { value: 'Active', label: 'Active' }, { value: 'Completed', label: 'Completed' }, { value: 'Overdue', label: 'Overdue' }]} />
        <SearchInput value={q} onChange={setQ} placeholder="Search projects" className="w-full sm:w-64" />
      </div>
      {list.length === 0 ? <Card pad={false}><Empty title="No projects match" /></Card> : (
        <TableWrap>
          <thead><tr><Th>Project</Th><Th>General contractor</Th><Th right>Project value</Th><Th right>Invoiced</Th><Th right>Collected</Th><Th right>Outstanding</Th><Th right>Retainage</Th><Th right>Past due</Th><Th right>Open inv.</Th><Th>Status</Th></tr></thead>
          <tbody>
            {list.map(({ p, c, s }) => (
              <tr key={p.id} onClick={() => nav('projects', p.id)} className="cursor-pointer hover:bg-slate-50/80">
                <Td><div className="font-semibold">{p.name}</div><div className="text-[12px] text-mute">{p.number}</div></Td>
                <Td>{c.name}</Td>
                <Td right>{usd(p.value)}</Td>
                <Td right><div>{usd(s.invoiced)}</div><div className="mt-1 w-24 ml-auto"><Progress value={(s.invoiced / p.value) * 100} tone="bg-navy" /></div></Td>
                <Td right className="text-emerald-700">{usd(s.collected)}</Td>
                <Td right className="font-semibold">{usd(s.outstanding)}</Td>
                <Td right>{usd(s.retainage)}</Td>
                <Td right>{s.overdueCount ? <span className="font-semibold text-red-600">{usd(s.pastDueAmt)}<span className="ml-1 text-[12px] font-normal">({s.overdueCount})</span></span> : <span className="text-mute">—</span>}</Td><Td right>{s.openCount}</Td>
                <Td><div className="flex gap-1.5"><Badge tone={p.status === 'Active' ? 'green' : 'slate'}>{p.status}</Badge>{s.overdueCount > 0 && <Badge tone="red" dot={false}>Overdue</Badge>}</div></Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </div>
  )
}

function ProjectDetail({ id }: { id: string }) {
  const { projects, customers, invoices, nav, toast, setDraft } = useApp()
  const p = projects.find((x) => x.id === id)!
  const c = customers.find((x) => x.id === p.customerId)!
  const list = invoices.filter((i) => i.projectId === id)
  const s = summarize(list)
  const pays = list.flatMap((i) => i.payments.map((x) => ({ ...x, inv: i.id }))).sort((a, b) => b.date.localeCompare(a.date))
  const retList = list.filter((i) => i.retainage > 0)
  const [ms, setMs] = useDemoSetting(`milestones:${id}`, p.milestones.map((m) => m.done))
  return (
    <div>
      <button onClick={() => nav('projects')} className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-mute hover:text-ink"><ArrowLeft size={15} />All projects</button>
      <PageHeader title={<span className="flex flex-wrap items-center gap-3">{p.name}<Badge tone={p.status === 'Active' ? 'green' : 'slate'}>{p.status}</Badge>{s.overdueCount > 0 && <Badge tone="red">{s.overdueCount} overdue</Badge>}</span>} sub={`${p.number} · ${c.name}`}
        actions={<Button onClick={() => { const t = list.filter((i) => dpd(i) > 0).sort((a, b) => dpd(b) - dpd(a))[0]; t ? setDraft({ invoiceId: t.id }) : toast('No overdue invoices to draft for', 'info') }}>Draft overdue reminder</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[['Project value', usd(p.value), ''], ['Total invoiced', usd(s.invoiced), `${Math.round((s.invoiced / p.value) * 100)}% of value`], ['Collected', usd(s.collected), `${Math.round((s.collected / s.invoiced) * 100)}% of invoiced`], ['Outstanding', usd(s.outstanding), `${usd(s.pastDueAmt)} past due`], ['Retainage held', usd(s.retainage), `${retList.length} invoices`]].map(([l, v, sub]) => (
          <Card key={l} className="!p-4"><div className="text-[12.5px] text-mute">{l}</div><div className="mt-1 text-[21px] font-semibold tracking-tight tnum">{v}</div><div className="text-[12px] text-mute">{sub || ' '}</div></Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Project overview" />
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <KV k="Location" v={<span className="flex items-center gap-1"><MapPin size={13} />{p.location}</span>} />
            <KV k="Project manager" v={<span className="flex items-center gap-1"><HardHat size={13} />{p.pm}</span>} />
            <KV k="Start" v={fmtDate(p.start)} />
            <KV k="Target completion" v={fmtDate(p.end)} />
          </dl>
          <div className="mt-5 space-y-3.5">
            <div><div className="mb-1 flex justify-between text-[12.5px]"><span className="text-mute">Billed to date</span><b className="tnum">{usd(s.invoiced)} / {usd(p.value)}</b></div><Progress value={(s.invoiced / p.value) * 100} tone="bg-navy" /></div>
            <div><div className="mb-1 flex justify-between text-[12.5px]"><span className="text-mute">Collected of billed</span><b className="tnum">{usd(s.collected)} / {usd(s.invoiced)}</b></div><Progress value={(s.collected / s.invoiced) * 100} /></div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Customer" action={<Button size="sm" variant="ghost" onClick={() => nav('customers', c.id)}>View</Button>} />
          <div className="text-[14px] font-semibold">{c.name}</div>
          <div className="mt-0.5 text-[13px] text-mute">{c.contact} · {c.city}</div>
          <div className="mt-3 space-y-1.5 text-[13px]"><a className="flex items-center gap-2 hover:underline" href={`mailto:${c.email}`}><Mail size={14} className="text-mute" />{c.email}</a><div className="flex items-center gap-2"><Phone size={14} className="text-mute" />{c.phone}</div></div>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[13px]"><span className="text-mute">Avg. days to pay</span><b className="tnum">{behaviour(c, invoices).avgDaysToPay ?? '—'} days</b></div>
        </Card>
      </div>

      <h3 className="mb-3 mt-7 text-[15px] font-semibold">Invoices</h3>
      <InvoiceTable list={list.slice().sort((a, b) => b.date.localeCompare(a.date))} hide={['customer', 'project']} />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card pad={false}>
          <div className="p-5 pb-3"><CardHeader title="Outstanding payment milestones" sub="Upcoming billings tied to project progress" /></div>
          <ul className="divide-y divide-line">
            {p.milestones.map((m, i) => (
              <li key={m.name} className="flex items-center gap-3 px-5 py-3">
                <input type="checkbox" checked={ms[i]} onChange={() => { setMs(ms.map((x, j) => (j === i ? !x : x))); toast(ms[i] ? 'Milestone reopened' : 'Milestone marked billed') }} className="size-4 accent-navy" />
                <div className="min-w-0 flex-1"><div className={`text-[13.5px] font-medium ${ms[i] ? 'text-mute line-through' : ''}`}>{m.name}</div><div className="text-[12px] text-mute">Target {fmtDate(m.due)} · {daysBetween(TODAY, m.due)} days</div></div>
                <b className="text-[13.5px] tnum">{usd(m.amount)}</b>
              </li>
            ))}
          </ul>
        </Card>
        <Card pad={false}>
          <div className="p-5 pb-3"><CardHeader title="Retainage breakdown" sub={`${usd(s.retainage)} held on this project`} /></div>
          {retList.length === 0 ? <Empty title="No retainage on this project" /> : (
            <ul className="divide-y divide-line">
              {retList.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[13px]"><div><div className="font-medium">{i.id}</div><div className="text-[12px] text-mute">{Math.round((i.retainage / i.amount) * 100)}% · release {shortDate(i.retRelease)}</div></div><div className="text-right"><div className="font-semibold tnum">{usd(i.retainage)}</div><div className="text-[12px] text-mute">{retStatusOf(i)}</div></div></li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <h3 className="mb-3 mt-7 text-[15px] font-semibold">Payment history</h3>
      <TableWrap>
        <thead><tr><Th>Date</Th><Th>Invoice</Th><Th>Method</Th><Th>Reference</Th><Th right>Amount</Th></tr></thead>
        <tbody>{pays.map((x) => <tr key={x.id}><Td>{fmtDate(x.date)}</Td><Td className="font-medium">{x.inv}</Td><Td>{x.method}</Td><Td className="text-mute">{x.ref}</Td><Td right className="font-medium text-emerald-700">{usd(x.amount, { cents: true })}</Td></tr>)}</tbody>
      </TableWrap>
      <Card className="mt-6"><CardHeader title="Internal notes" /><NotesPanel k={`prj:${p.id}`} /></Card>
    </div>
  )
}
