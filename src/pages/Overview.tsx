import { ArrowRight, Landmark, AlertOctagon, Clock, CreditCard, FileUp, PhoneCall, Handshake, Scale, Upload, Plus } from 'lucide-react'
import { useApp } from '../store'
import { isDisputed, isStale, outstandingOf, retStatusOf } from '../lib/derive'
import { agingBuckets, collectedBetween, monthlySeries, pastDueBreakdown, summarize } from '../lib/stats'
import { Button, Card, CardHeader, StatCard, Progress } from '../components/ui'
import { ColumnChart, LineChart, StackedBar } from '../components/charts'
import { PageHeader } from '../components/PageHeader'
import { TODAY, addDays, startOfMonth, addMonths, monthKey, daysBetween } from '../lib/dates'
import { cx, relDay, usd } from '../lib/format'

const BUCKET_LABELS = ['Current', '1–30 days', '31–60 days', '61–90 days', '90+ days']
const BUCKET_COLORS = ['#10b981', '#f5b73b', '#f08a2c', '#e5484d', '#a61e2a']
/** Percentage change, or null when there is no comparable history. */
const change = (cur: number, prev: number) => (prev > 0 ? ((cur - prev) / prev) * 100 : null)
const fmtPct = (p: number | null) => (p === null ? undefined : `${p >= 0 ? '+' : '−'}${Math.abs(p).toFixed(1)}%`)

export default function Overview() {
  const { invoices, customers, activity, nav, setImportOpen, setAddOpen, setOpenInvoice } = useApp()
  const cur = summarize(invoices)
  const prevAsOf = addDays(TODAY, -30)
  const prev = summarize(invoices, prevAsOf)
  const hasPrev = invoices.some((i) => i.date <= prevAsOf)
  const monthStart = startOfMonth(TODAY)
  const prevMonthStart = addMonths(monthKey(TODAY), -1) + '-01'
  const elapsed = daysBetween(monthStart, TODAY)
  const collected = collectedBetween(invoices, monthStart, TODAY)
  const prevMonthEnd = addDays(monthStart, -1)
  const prevPeriodEnd = addDays(prevMonthStart, elapsed)
  const prevCollected = collectedBetween(invoices, prevMonthStart, prevPeriodEnd > prevMonthEnd ? prevMonthEnd : prevPeriodEnd)
  const total = cur.outstanding
  const buckets = agingBuckets(invoices)
  const bd = pastDueBreakdown(invoices)
  const series = monthlySeries(invoices, 6)
  const cmp = (c: number, p: number) => (hasPrev ? change(c, p) : null)
  const dOut = cmp(cur.outstanding, prev.outstanding), dPd = cmp(cur.pastDueAmt, prev.pastDueAmt), dRet = cmp(cur.retainage, prev.retainage), dCol = change(collected, prevCollected)
  const stale = invoices.filter(isStale).length
  const promisesToday = invoices.filter((i) => i.promise?.status === 'Pending' && i.promise.date === TODAY).length
  const disputes = invoices.filter((i) => isDisputed(i) && outstandingOf(i) > 0).length
  const approaching = invoices.filter((i) => i.retainage > 0 && retStatusOf(i) === 'Approaching release').length
  const alerts = [
    { n: stale, text: `invoices overdue without a recent follow-up`, sub: 'No contact in the last 14 days', icon: <Clock size={16} />, tone: 'text-red-600 bg-red-50', go: () => nav('invoices', undefined, { stale: true }) },
    { n: promisesToday, text: 'payment promises due today', sub: 'Confirm that funds are arriving', icon: <Handshake size={16} />, tone: 'text-amber-700 bg-amber-50', go: () => nav('followups', undefined, { tab: 'today' }) },
    { n: disputes, text: 'invoices with unresolved disputes', sub: 'Needs a resolution path', icon: <Scale size={16} />, tone: 'text-violet-700 bg-violet-50', go: () => nav('invoices', undefined, { status: 'Disputed' }) },
    { n: approaching, text: 'retainage balances approaching release', sub: 'Release expected within 45 days', icon: <Landmark size={16} />, tone: 'text-sky-700 bg-sky-50', go: () => nav('retainage', undefined, { status: 'Approaching release' }) },
  ]
  const top = customers.map((c) => {
    const m = summarize(invoices.filter((i) => i.customerId === c.id))
    return { c, out: m.outstanding, od: m.pastDueAmt }
  }).sort((a, b) => b.out - a.out)
  const icons: Record<string, [React.ReactNode, string]> = {
    payment: [<CreditCard size={14} />, 'bg-emerald-50 text-emerald-700'], import: [<FileUp size={14} />, 'bg-slate-100 text-ink2'], followup: [<PhoneCall size={14} />, 'bg-sky-50 text-sky-700'],
    promise: [<Handshake size={14} />, 'bg-amber-50 text-amber-700'], dispute: [<AlertOctagon size={14} />, 'bg-violet-50 text-violet-700'],
  }
  return (
    <div>
      <PageHeader title="Good morning, Alex" sub="Here’s your receivables overview." actions={<>
        <Button icon={<Upload size={15} />} onClick={() => setImportOpen(true)}>Import invoices</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAddOpen(true)}>Add invoice</Button>
      </>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Outstanding" value={usd(total)} delta={fmtPct(dOut)} good={(dOut ?? 0) <= 0} sub={dOut === null ? 'No comparison data' : 'vs. 30 days ago'} onClick={() => nav('invoices')} />
        <StatCard label="Total Past Due" value={usd(cur.pastDueAmt)} delta={fmtPct(dPd)} good={(dPd ?? 0) <= 0} sub={dPd === null ? `${cur.overdueCount} invoices` : `${cur.overdueCount} invoices · vs. 30 days ago`} onClick={() => nav('invoices', undefined, { due: 'past' })} />
        <StatCard label="Collected This Month" value={usd(collected)} delta={fmtPct(dCol)} good={(dCol ?? 0) >= 0} sub={dCol === null ? 'No comparison data' : 'vs. same days last month'} onClick={() => nav('reports', undefined, { tab: 'collection' })} />
        <StatCard label="Retainage Held" value={usd(cur.retainage)} delta={fmtPct(dRet)} good sub={dRet === null ? 'Unreleased balances' : 'vs. 30 days ago'} onClick={() => nav('retainage')} />
      </div>

      <Card className="mt-4">
        <CardHeader title="Outstanding balance breakdown" sub="Collectible balance after payments and retainage. Every row below reconciles to Total Outstanding." />
        <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
          {[
            { l: 'Not yet due', v: bd.current, n: cur.openCount - bd.unpaidCount - bd.partialCount - bd.disputedCount, tone: 'text-ink', go: () => nav('invoices', undefined, { due: 'notdue' }) },
            { l: 'Overdue · unpaid', v: bd.unpaid, n: bd.unpaidCount, tone: 'text-red-600', go: () => nav('invoices', undefined, { status: 'Overdue' }) },
            { l: 'Overdue · partially paid', v: bd.partial, n: bd.partialCount, tone: 'text-red-600', go: () => nav('invoices', undefined, { status: 'Partially paid', due: 'past' }) },
            { l: 'Overdue · disputed', v: bd.disputed, n: bd.disputedCount, tone: 'text-violet-700', go: () => nav('invoices', undefined, { status: 'Disputed', due: 'past' }) },
            { l: 'Total outstanding', v: total, n: cur.openCount, tone: 'text-ink', go: () => nav('invoices') },
          ].map((x) => (
            <button key={x.l} onClick={x.go} className="bg-white p-3.5 text-left hover:bg-slate-50"><div className="text-[12px] text-mute">{x.l}</div><div className={cx('mt-0.5 text-[17px] font-semibold tnum', x.tone)}>{usd(x.v)}</div><div className="text-[12px] text-mute">{x.n} invoice{x.n === 1 ? '' : 's'}</div></button>
          ))}
        </div>
        <p className="mt-3 text-[12.5px] text-mute">
          <b className="font-semibold text-ink">Total past due {usd(bd.total)}</b> = unpaid + partially paid + disputed overdue balances. Disputed balance across all invoices (including not yet due): <b className="font-semibold text-ink">{usd(cur.disputedAmt)}</b>. Retainage held ({usd(cur.retainage)}) is excluded from these balances.
        </p>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Accounts receivable aging" sub={`${usd(total)} outstanding across ${cur.openCount} open invoices`} action={<Button size="sm" variant="ghost" onClick={() => nav('reports', undefined, { tab: 'aging' })}>Full report <ArrowRight size={14} /></Button>} />
          <ColumnChart height={230} data={buckets.map((v, i) => ({ label: BUCKET_LABELS[i], value: v, color: BUCKET_COLORS[i] }))} onClick={(i) => nav('invoices', undefined, { bucket: i })} format={(n) => usd(n)} />
          <div className="mt-5"><StackedBar parts={buckets.map((v, i) => ({ label: BUCKET_LABELS[i], value: v, color: BUCKET_COLORS[i] }))} /></div>
          <p className="mt-3 text-[12.5px] text-mute"><b className="font-semibold text-ink">{usd(bd.total)}</b> is past due ({total ? Math.round((bd.total / total) * 100) : 0}% of receivables) and equals the sum of the four overdue buckets. Select a bar to see those invoices.</p>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="Collection performance" sub="Recorded payments by month" action={<span className="text-[12px] text-mute">Current month is month-to-date</span>} />
          <LineChart labels={series.map((m) => m.label)} series={[{ name: 'Collected', color: '#059669', values: series.map((m) => m.collected) }]} height={250} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card pad={false}>
          <div className="p-5 pb-2"><CardHeader title="Needs your attention" sub="Select an alert to open the filtered list" /></div>
          <div className="px-2 pb-2">
            {alerts.map((a) => (
              <button key={a.text} onClick={a.go} className="group flex w-full items-center gap-3.5 rounded-lg px-3 py-3 text-left hover:bg-slate-50">
                <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-lg', a.tone)}>{a.icon}</span>
                <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium"><b className="tnum">{a.n}</b> {a.text}</span><span className="block text-[12.5px] text-mute">{a.sub}</span></span>
                <ArrowRight size={15} className="text-faint transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Recent activity" />
          <ul className="space-y-4">
            {activity.slice().sort((a, b) => b.when.localeCompare(a.when)).slice(0, 7).map((a) => (
              <li key={a.id}>
                <button onClick={() => (a.link?.id && a.link.page === 'invoices' ? setOpenInvoice(a.link.id) : a.link && nav(a.link.page as any, a.link.id))} className="flex w-full gap-3 text-left">
                  <span className={cx('mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full', icons[a.kind][1])}>{icons[a.kind][0]}</span>
                  <span className="min-w-0"><span className="block text-[13px] font-medium leading-snug">{a.text}</span><span className="block truncate text-[12px] text-mute">{a.sub} · {relDay(a.when.slice(0, 10))}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Top outstanding customers" action={<Button size="sm" variant="ghost" onClick={() => nav('customers')}>All <ArrowRight size={14} /></Button>} />
          <ul className="space-y-4">
            {top.map(({ c, out, od }, i) => (
              <li key={c.id}>
                <button onClick={() => nav('customers', c.id)} className="block w-full text-left">
                  <div className="flex items-baseline justify-between gap-3"><span className="truncate text-[13.5px] font-medium"><span className="mr-2 text-faint tnum">{i + 1}</span>{c.name}</span><span className="text-[13.5px] font-semibold tnum">{usd(out)}</span></div>
                  <Progress value={(out / top[0].out) * 100} tone="bg-navy" className="my-1.5" />
                  <div className="flex justify-between text-[12px]"><span className="text-mute">{Math.round((out / total) * 100)}% of receivables</span><span className={od ? 'font-medium text-red-600' : 'text-mute'}>{usd(od)} past due</span></div>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
