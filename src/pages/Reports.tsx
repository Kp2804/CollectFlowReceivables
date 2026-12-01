import { useState, type ReactNode } from 'react'
import { Download, Printer, FileText, Table2 } from 'lucide-react'
import { useApp } from '../store'
import { BUCKETS, bucketOf, dpd, heldRet, outstandingOf, retStatusOf, RET_STATUSES } from '../lib/derive'
import { agingBuckets, behaviour, followupEffectiveness, monthlySeries, summarize } from '../lib/stats'
import { Button, Card, CardHeader, MenuItem, Popover, Select, Tabs, TableWrap, Td, Th } from '../components/ui'
import { ColumnChart, Donut, HBars, LineChart } from '../components/charts'
import { PageHeader } from '../components/PageHeader'
import { TODAY, addDays } from '../lib/dates'
import { usd } from '../lib/format'
import { retTone } from './Retainage'

type Tab = 'aging' | 'collection' | 'behaviour' | 'projects' | 'retainage' | 'followups'
const COLORS = ['#10b981', '#f5b73b', '#f08a2c', '#e5484d', '#a61e2a']
const RET_COL: Record<string, string> = { Held: '#94a3b8', 'Approaching release': '#f5b73b', Overdue: '#e5484d', 'Release requested': '#38bdf8', Disputed: '#8b5cf6', Released: '#10b981' }

export default function Reports() {
  const { invoices, customers, projects, route, toast, range } = useApp()
  const [tab, setTab] = useState<Tab>(route.params.tab ?? 'aging')
  const [cust, setCust] = useState('all'), [proj, setProj] = useState('all')
  const fi = invoices.filter((i) => (cust === 'all' || i.customerId === cust) && (proj === 'all' || i.projectId === proj))
  const cn = (id: string) => customers.find((c) => c.id === id)?.name ?? 'Unknown'
  let chart: ReactNode, head: string[], rows: (string | number)[][], title = '', sub = ''

  if (tab === 'aging') {
    title = 'Accounts receivable aging'; sub = 'Outstanding balances by days past due'
    const b = agingBuckets(fi)
    chart = <ColumnChart height={240} data={b.map((v, i) => ({ label: i === 0 ? 'Current' : BUCKETS[i] + ' days', value: v, color: COLORS[i] }))} format={(n) => usd(n)} />
    head = ['Customer', ...BUCKETS.map((x) => (x === 'Current' ? x : x + ' days')), 'Total']
    rows = customers.filter((c) => cust === 'all' || c.id === cust).map((c) => { const bb = agingBuckets(fi.filter((i) => i.customerId === c.id)); return [c.name, ...bb, bb.reduce((a, x) => a + x, 0)] })
  } else if (tab === 'collection') {
    title = 'Collection performance'; sub = `Billed versus collected from recorded invoices and payments · ${range.label}`
    const m = monthlySeries(fi, 6).filter((x) => x.key >= range.from.slice(0, 7))
    chart = m.length ? <LineChart labels={m.map((x) => x.label)} height={270} series={[{ name: 'Collected', color: '#059669', values: m.map((x) => x.collected) }, { name: 'Billed', color: '#94a3b8', values: m.map((x) => x.billed), dashed: true }]} /> : <p className="text-[13px] text-mute">No months in range.</p>
    head = ['Month', 'Billed', 'Collected', 'Collection rate']
    rows = m.map((x) => [x.key, x.billed, x.collected, x.billed ? `${Math.round((x.collected / x.billed) * 100)}%` : '—'])
  } else if (tab === 'behaviour') {
    title = 'Customer payment behaviour'; sub = 'How long each customer takes to pay'
    const cs = customers.filter((c) => cust === 'all' || c.id === cust).map((c) => ({ c, b: behaviour(c, invoices) }))
    chart = <HBars rows={cs.map(({ c, b }) => ({ label: c.name, sub: b.reliability, value: b.avgDaysToPay ?? 0, color: (b.avgDaysToPay ?? 0) > 55 ? '#e5484d' : (b.avgDaysToPay ?? 0) > 45 ? '#f5b73b' : '#10b981' }))} format={(n) => (n ? `${n} days` : 'No data')} />
    head = ['Customer', 'Avg. days to pay', 'Avg. delay (days)', '% paid late', 'Paid invoices', 'Reliability']
    rows = cs.map(({ c, b }) => [c.name, b.avgDaysToPay ?? '—', b.avgDelay ?? '—', b.pctLate === null ? '—' : `${b.pctLate}%`, b.paidCount, b.reliability])
  } else if (tab === 'projects') {
    title = 'Project-wise outstanding balances'; sub = 'Outstanding (navy) with past-due portion (red)'
    const ps = projects.filter((p) => proj === 'all' || p.id === proj)
    const data = ps.map((p) => ({ p, s: summarize(fi.filter((i) => i.projectId === p.id)) }))
    chart = <HBars rows={data.map(({ p, s }) => ({ label: p.name, sub: p.number, value: s.outstanding, value2: s.overdueAmt }))} />
    head = ['Project', 'Invoiced', 'Collected', 'Outstanding', 'Past due', 'Retainage']
    rows = data.map(({ p, s }) => [p.name, s.invoiced, s.collected, s.outstanding, s.overdueAmt, s.retainage])
  } else if (tab === 'retainage') {
    title = 'Retainage report'; sub = 'Retainage by release status and project'
    const rl = fi.filter((i) => i.retainage > 0 && i.retState !== 'Released')
    const parts = RET_STATUSES.filter((s) => s !== 'Released').map((s) => ({ label: s, value: rl.filter((i) => retStatusOf(i) === s).reduce((a, i) => a + i.retainage, 0), color: RET_COL[s] }))
    const tot = rl.reduce((a, i) => a + i.retainage, 0)
    chart = (
      <div className="flex flex-wrap items-center gap-8"><Donut parts={parts} size={190} center={{ top: usd(tot, { compact: true }), bottom: 'held' }} />
        <ul className="min-w-48 flex-1 space-y-2.5">{parts.map((p) => <li key={p.label} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2"><i className="size-2.5 rounded-sm" style={{ background: p.color }} />{p.label}</span><b className="tnum">{usd(p.value)}</b></li>)}</ul></div>
    )
    head = ['Project', 'Held', 'Approaching', 'Overdue', 'Next release']
    rows = projects.filter((p) => proj === 'all' || p.id === proj).map((p) => { const l = rl.filter((i) => i.projectId === p.id); return [p.name, l.reduce((a, i) => a + i.retainage, 0), l.filter((i) => retStatusOf(i) === 'Approaching release').reduce((a, i) => a + i.retainage, 0), l.filter((i) => retStatusOf(i) === 'Overdue').reduce((a, i) => a + i.retainage, 0), l.map((i) => i.retRelease).sort()[0] ?? '—'] })
  } else {
    title = 'Follow-up effectiveness'; sub = `Share of logged contacts followed by a payment within 14 days · ${range.label}`
    const eff = Object.entries(followupEffectiveness(invoices, range.from)).map(([type, v]) => ({ type, ...v, rate: v.contacts ? Math.round((v.paid / v.contacts) * 100) : 0 }))
    chart = eff.length ? <HBars rows={eff.map((e) => ({ label: e.type, sub: `${e.contacts} contacts`, value: e.rate, color: e.rate >= 50 ? '#10b981' : '#10224a' }))} format={(n) => `${n}%`} /> : <p className="text-[13px] text-mute">No contacts logged in this range.</p>
    head = ['Contact type', 'Contacts', 'Paid within 14 days', 'Rate']
    rows = eff.map((e) => [e.type, e.contacts, e.paid, `${e.rate}%`])
  }
  const money = (c: string | number, j: number) => (typeof c === 'number' && !['Avg. days to pay', 'Avg. delay (days)', 'Contacts', 'Paid within 14 days', 'Paid invoices'].includes(head[j]) ? usd(c) : c)
  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const csv = [head, ...rows].map((r) => r.map(esc).join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `collectflow-${tab}-report.csv`; a.click()
    toast('CSV exported')
  }
  const sm = summarize(fi)
  const last90 = invoices.filter((i) => i.date >= addDays(TODAY, -90)).reduce((a, i) => a + i.amount, 0)
  const bs = customers.map((c) => behaviour(c, invoices))
  const paidDays = bs.filter((x) => x.avgDaysToPay !== null)
  const fe = Object.values(followupEffectiveness(invoices, range.from))
  const feTot = fe.reduce((a, x) => a + x.contacts, 0), fePaid = fe.reduce((a, x) => a + x.paid, 0)
  const kpis: Record<Tab, [string, string][]> = {
    aging: [['Past due share', sm.outstanding ? Math.round((sm.pastDueAmt / sm.outstanding) * 100) + '%' : '0%'], ['90+ days', usd(agingBuckets(fi)[4])]],
    collection: [['Collected in range', usd(monthlySeries(fi, 6).filter((x) => x.key >= range.from.slice(0, 7)).reduce((a, x) => a + x.collected, 0))], ['DSO (outstanding ÷ 90-day billings × 90)', last90 ? Math.round((sm.outstanding / last90) * 90) + ' days' : 'No data']],
    behaviour: [['Avg. days to pay (all customers)', paidDays.length ? Math.round(paidDays.reduce((a, x) => a + x.avgDaysToPay!, 0) / paidDays.length) + ' days' : 'No data'], ['Customers at risk', bs.filter((x) => x.reliability === 'At risk').length + '']],
    projects: [['Total outstanding', usd(sm.outstanding)], ['Retainage held', usd(sm.retainage)]],
    retainage: [['Total held', usd(sm.retainage)], ['Overdue retainage', usd(fi.filter((i) => i.retainage > 0 && retStatusOf(i) === 'Overdue').reduce((s, i) => s + i.retainage, 0))]],
    followups: [['Contacts logged', feTot + ''], ['Paid within 14 days', feTot ? Math.round((fePaid / feTot) * 100) + '%' : 'No data']],
  }
  return (
    <div className="print:p-0">
      <PageHeader title="Reports" sub="Analyse receivables, collections and customer behaviour." actions={
        <Popover align="right" width="w-52" trigger={(_, t) => <Button variant="primary" icon={<Download size={15} />} onClick={t}>Export</Button>}>
          {(close) => <><MenuItem icon={<Table2 size={15} />} onClick={() => { close(); exportCsv() }}>Download CSV</MenuItem><MenuItem icon={<FileText size={15} />} onClick={() => { close(); toast('PDF export prepared (simulated)') }}>Export PDF</MenuItem><MenuItem icon={<Printer size={15} />} onClick={() => { close(); window.print() }}>Print report</MenuItem></>}
        </Popover>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'aging', label: 'AR aging' }, { value: 'collection', label: 'Collection performance' }, { value: 'behaviour', label: 'Customer behaviour' }, { value: 'projects', label: 'Project balances' }, { value: 'retainage', label: 'Retainage' }, { value: 'followups', label: 'Follow-up effectiveness' }]} />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="flex h-9 items-center rounded-lg border border-line bg-white px-3 text-[13px]"><span className="mr-1.5 text-mute">Period</span><b>{range.label}</b></span>
        <Select value={cust} onChange={setCust} label="Customer" width="w-72" options={[{ value: 'all', label: 'All' }, ...customers.map((c) => ({ value: c.id, label: c.name }))]} />
        <Select value={proj} onChange={setProj} label="Project" width="w-72" options={[{ value: 'all', label: 'All' }, ...projects.map((p) => ({ value: p.id, label: p.name }))]} />
        {(tab === 'collection' || tab === 'followups') && <span className="text-[12.5px] text-mute">Customer and project filters don’t apply here; the period follows the header date filter.</span>}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardHeader title={title} sub={sub} />{chart}</Card>
        <div className="grid gap-4 self-start">
          {kpis[tab].map(([l, v]) => <Card key={l} className="!p-4"><div className="text-[12.5px] text-mute">{l}</div><div className="mt-1 text-[24px] font-semibold tracking-tight tnum">{v}</div></Card>)}
          <Card className="!p-4 text-[12.5px] leading-relaxed text-mute">Reports are calculated from your invoice, payment and follow-up records. Snapshot reports (aging, balances, retainage) show today’s position; the header date filter sets the period for collection and follow-up reports.</Card>
        </div>
      </div>
      <div className="mt-4"><TableWrap>
        <thead><tr>{head.map((h, i) => <Th key={h} right={i > 0 && typeof rows[0]?.[i] === 'number'}>{h}</Th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j} right={typeof c === 'number'} className={j === 0 ? 'font-medium' : ''}>{money(c, j)}</Td>)}</tr>)}</tbody>
      </TableWrap></div>
    </div>
  )
}
