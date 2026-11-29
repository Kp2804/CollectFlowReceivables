import { ArrowRight, BellRing, Landmark, AlertOctagon, Clock, CreditCard, FileUp, PhoneCall, Handshake, Scale, Upload, Plus } from 'lucide-react'
import { useApp } from '../store'
import { BUCKETS, bucketOf, dpd, heldRet, isDisputed, isStale, outstandingOf, retStatusOf, statusOf } from '../lib/derive'
import { COLLECTED_THIS_MONTH_BASE, monthlyCollected } from '../data'
import { Button, Card, CardHeader, StatCard, Progress } from '../components/ui'
import { ColumnChart, LineChart, StackedBar } from '../components/charts'
import { PageHeader } from '../components/PageHeader'
import { TODAY, cx, relDay, usd } from '../lib/format'

const BUCKET_LABELS = ['Current', '1–30 days', '31–60 days', '61–90 days', '90+ days']
const BUCKET_COLORS = ['#10b981', '#f5b73b', '#f08a2c', '#e5484d', '#a61e2a']

export default function Overview() {
  const { invoices, customers, activity, nav, collectedExtra, setImportOpen, setAddOpen, setOpenInvoice } = useApp()
  const outs = invoices.map(outstandingOf)
  const total = outs.reduce((a, b) => a + b, 0)
  const overdue = invoices.filter((i) => statusOf(i) === 'Overdue').reduce((s, i) => s + outstandingOf(i), 0)
  const pastDue = invoices.filter((i) => dpd(i) > 0).reduce((s, i) => s + outstandingOf(i), 0)
  const collected = COLLECTED_THIS_MONTH_BASE + collectedExtra
  const ret = invoices.reduce((s, i) => s + heldRet(i), 0)
  const buckets = [0, 0, 0, 0, 0]
  invoices.forEach((i) => (buckets[bucketOf(i)] += outstandingOf(i)))
  const pct = (cur: number, prev: number) => { const p = ((cur - prev) / prev) * 100; return `${p >= 0 ? '+' : '−'}${Math.abs(p).toFixed(1)}%` }
  const prev = { total: 519800, overdue: 112600, collected: 183200, ret: 64500 }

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
    const mine = invoices.filter((i) => i.customerId === c.id)
    return { c, out: mine.reduce((s, i) => s + outstandingOf(i), 0), od: mine.filter((i) => dpd(i) > 0).reduce((s, i) => s + outstandingOf(i), 0) }
  }).sort((a, b) => b.out - a.out)
  const icons: Record<string, [React.ReactNode, string]> = {
    payment: [<CreditCard size={14} />, 'bg-emerald-50 text-emerald-700'], import: [<FileUp size={14} />, 'bg-slate-100 text-ink2'], followup: [<PhoneCall size={14} />, 'bg-sky-50 text-sky-700'],
    promise: [<Handshake size={14} />, 'bg-amber-50 text-amber-700'], dispute: [<AlertOctagon size={14} />, 'bg-violet-50 text-violet-700'],
  }
  const labels = monthlyCollected.map((m) => m.label)
  const values = monthlyCollected.map((m, i) => (i === 5 ? collected : m.value))

  return (
    <div>
      <PageHeader title="Good morning, Alex" sub="Here’s your receivables overview." actions={<>
        <Button icon={<Upload size={15} />} onClick={() => setImportOpen(true)}>Import invoices</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAddOpen(true)}>Add invoice</Button>
      </>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Outstanding" value={usd(total)} delta={pct(total, prev.total)} good={total <= prev.total} sub="vs. last month" spark={[519, 508, 497, 512, 501, 486]} onClick={() => nav('invoices')} />
        <StatCard label="Overdue" value={usd(overdue)} delta={pct(overdue, prev.overdue)} good={overdue <= prev.overdue} sub={`of ${usd(pastDue)} past due incl. disputed / partial`} spark={[96, 101, 108, 112, 121, 128]} onClick={() => nav('invoices', undefined, { status: 'Overdue' })} />
        <StatCard label="Collected This Month" value={usd(collected)} delta={pct(collected, prev.collected)} good sub="vs. same days last month" spark={[168, 183, 196, 172, 204, 215]} onClick={() => nav('reports', undefined, { tab: 'collection' })} />
        <StatCard label="Retainage Held" value={usd(ret)} delta={pct(ret, prev.ret)} good sub="vs. last month" spark={[52, 55, 59, 61, 65, 72]} onClick={() => nav('retainage')} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Accounts receivable aging" sub={`${usd(total)} outstanding across ${invoices.filter((i) => outstandingOf(i) > 0).length} open invoices`} action={<Button size="sm" variant="ghost" onClick={() => nav('reports', undefined, { tab: 'aging' })}>Full report <ArrowRight size={14} /></Button>} />
          <ColumnChart height={230} data={buckets.map((v, i) => ({ label: BUCKET_LABELS[i], value: v, color: BUCKET_COLORS[i] }))} onClick={(i) => nav('invoices', undefined, { bucket: i })} format={(n) => usd(n)} />
          <div className="mt-5"><StackedBar parts={buckets.map((v, i) => ({ label: BUCKET_LABELS[i], value: v, color: BUCKET_COLORS[i] }))} /></div>
          <p className="mt-3 text-[12.5px] text-mute"><b className="font-semibold text-ink">{usd(buckets.slice(1).reduce((a, b) => a + b, 0))}</b> is past due ({Math.round((buckets.slice(1).reduce((a, b) => a + b, 0) / total) * 100)}% of receivables). Select a bar to see those invoices.</p>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="Collection performance" sub="Payments collected, last 6 months" action={<span className="rounded-md bg-emerald-50 px-2 py-1 text-[12px] font-medium text-emerald-700">{pct(values[5], values[4])} MoM</span>} />
          <LineChart labels={labels} series={[{ name: 'Collected', color: '#059669', values }]} height={250} />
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
                  <div className="flex justify-between text-[12px]"><span className="text-mute">{Math.round((out / total) * 100)}% of receivables</span><span className={od ? 'font-medium text-red-600' : 'text-mute'}>{usd(od)} overdue</span></div>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
