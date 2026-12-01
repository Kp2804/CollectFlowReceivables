import { useState } from 'react'
import { CalendarPlus, Check, RotateCcw, Clock, ExternalLink, X, Phone, Mail, MessageSquare } from 'lucide-react'
import { useApp } from '../store'
import type { Followup } from '../data'
import { dpd, isDisputed, lastContact, outstandingOf, paidOf, nextActionOf } from '../lib/derive'
import { Badge, Button, Card, Drawer, Empty, KV, Tabs, Timeline } from '../components/ui'
import { StatusBadge } from '../components/invoice'
import { DraftAssistant } from '../components/DraftAssistant'
import { PageHeader } from '../components/PageHeader'
import { TODAY, addDays, cx, fmtDate, relDay, shortDate, usd } from '../lib/format'

type Tab = 'today' | 'upcoming' | 'overdue' | 'completed'
const chIcon = { Call: <Phone size={13} />, Email: <Mail size={13} />, Text: <MessageSquare size={13} /> }

export default function Followups() {
  const { followups: allFollowups, invoices, customers, projects, route, setScheduleFor } = useApp()
  // Only follow-ups that reference a real invoice, and drop open ones on invoices with nothing left to collect.
  const followups = allFollowups.filter((f) => { const i = invoices.find((x) => x.id === f.invoiceId); return i && customers.some((c) => c.id === i.customerId) && projects.some((p) => p.id === i.projectId) && (f.status === 'done' || outstandingOf(i) > 0) })
  const [tab, setTab] = useState<Tab>((route.params.tab as Tab) ?? 'today')
  const [sel, setSel] = useState<string | null>(null)
  const inTab = (f: Followup, t: Tab) => (t === 'completed' ? f.status === 'done' : f.status === 'open' && (t === 'today' ? f.due === TODAY : t === 'upcoming' ? f.due > TODAY : f.due < TODAY))
  const counts = (['today', 'upcoming', 'overdue', 'completed'] as Tab[]).map((t) => followups.filter((f) => inTab(f, t)).length)
  const list = followups.filter((f) => inTab(f, tab)).sort((a, b) => (tab === 'completed' ? (b.doneOn ?? '').localeCompare(a.doneOn ?? '') : a.due.localeCompare(b.due)))
  const cur = list.find((f) => f.id === sel) ?? list[0]
  const detail = cur ? <Detail f={cur} onClose={() => setSel(null)} /> : null
  const rows = list.map((f) => {
    const i = invoices.find((x) => x.id === f.invoiceId)!
    return { f, i, c: customers.find((c) => c.id === i.customerId)!, p: projects.find((p) => p.id === i.projectId)! }
  })
  const todayAmt = followups.filter((f) => inTab(f, 'today')).reduce((s, f) => s + outstandingOf(invoices.find((i) => i.id === f.invoiceId)!), 0)
  return (
    <div>
      <PageHeader title="Follow-ups" sub={`${counts[0]} due today · ${usd(todayAmt)} in play · prioritise promises and the oldest balances.`} actions={<Button variant="primary" icon={<CalendarPlus size={15} />} onClick={() => setScheduleFor({})}>Schedule follow-up</Button>} />
      <Tabs value={tab} onChange={(t) => { setTab(t); setSel(null) }} tabs={[{ value: 'today', label: 'Due Today', count: counts[0] }, { value: 'upcoming', label: 'Upcoming', count: counts[1] }, { value: 'overdue', label: 'Overdue', count: counts[2] }, { value: 'completed', label: 'Completed', count: counts[3] }]} />
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_540px]">
        <div className="space-y-2.5">
          {rows.length === 0 && <Card pad={false}><Empty title={tab === 'completed' ? 'Nothing completed yet' : 'You’re all caught up'} sub="No follow-ups in this view. Use Schedule follow-up to add one." /></Card>}
          {rows.map(({ f, i, c, p }) => {
            const lc = lastContact(i), d = dpd(i)
            const active = cur?.id === f.id
            return (
              <button key={f.id} onClick={() => setSel(f.id)} className={cx('block w-full rounded-xl border bg-white p-4 text-left transition-colors', active ? 'border-navy ring-1 ring-navy' : 'border-line hover:border-slate-300')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><div className="truncate text-[14px] font-semibold">{c.name}</div><div className="mt-0.5 truncate text-[12.5px] text-mute">{i.id} · {p.name}</div></div>
                  <div className="text-right"><div className="text-[15px] font-semibold tnum">{usd(outstandingOf(i))}</div>{d > 0 ? <div className="text-[12px] font-medium text-red-600">{d} days overdue</div> : <div className="text-[12px] text-mute">Due {shortDate(i.due)}</div>}</div>
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[13px]"><span className="mt-0.5 text-mute">{chIcon[f.channel]}</span><span className="text-ink2"><b className="font-medium text-ink">Next: </b>{f.action}</span></div>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-mute">
                  <span>Last contact: {lc ? `${shortDate(lc.date)} (${lc.type.toLowerCase()})` : 'None'}</span>
                  <span className={f.due < TODAY && f.status === 'open' ? 'font-medium text-red-600' : ''}>{f.status === 'done' ? `Completed ${shortDate(f.doneOn)}` : `Scheduled ${relDay(f.due).toLowerCase() === 'today' ? 'today' : shortDate(f.due)}`}</span>
                  {isDisputed(i) && <Badge tone="purple" dot={false}>Disputed</Badge>}
                  {i.promise?.status === 'Pending' && <Badge tone="amber" dot={false}>Promise {shortDate(i.promise.date)}</Badge>}
                </div>
              </button>
            )
          })}
        </div>
        <div className="sticky top-24 hidden lg:block">{detail ?? <Card pad={false}><Empty title="Select a follow-up" /></Card>}</div>
      </div>
      <div className="lg:hidden"><Drawer open={!!sel && !!cur} onClose={() => setSel(null)}>{cur && <div className="h-full overflow-auto p-4"><Detail f={cur} onClose={() => setSel(null)} mobile /></div>}</Drawer></div>
    </div>
  )
}

function Detail({ f, onClose, mobile }: { f: Followup; onClose: () => void; mobile?: boolean }) {
  const { invoices, customers, projects, setFollowup, setOpenInvoice, toast } = useApp()
  const i = invoices.find((x) => x.id === f.invoiceId)!
  const c = customers.find((x) => x.id === i.customerId)!, p = projects.find((x) => x.id === i.projectId)!
  const d = dpd(i)
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div><div className="text-[12px] font-medium uppercase tracking-wide text-mute">Follow-up detail</div><h3 className="mt-1 text-[17px] font-semibold tracking-tight">{c.name}</h3><p className="text-[13px] text-mute">{c.contact} · {c.phone}</p></div>
          <div className="flex items-center gap-2"><StatusBadge inv={i} />{mobile && <button onClick={onClose} className="rounded-md p-1 text-mute hover:bg-slate-100"><X size={18} /></button>}</div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
          <KV k="Invoice" v={i.id} /><KV k="Project" v={p.name} /><KV k="Outstanding" v={usd(outstandingOf(i))} />
          <KV k="Due date" v={fmtDate(i.due)} /><KV k="Days overdue" v={d > 0 ? <span className="text-red-600">{d}</span> : '0'} /><KV k="Paid to date" v={usd(paidOf(i))} />
        </dl>
        <div className="mt-4 rounded-lg bg-slate-50 p-3 text-[13px]"><b>Recommended: </b>{f.action}<div className="mt-0.5 text-[12px] text-mute">Suggested by invoice status: {nextActionOf(i)}</div></div>
        {isDisputed(i) && <div className="mt-3 rounded-lg border border-violet-200 bg-violet-50/60 p-3 text-[12.5px] text-violet-900"><b>Open dispute:</b> {i.dispute!.reason}<br />Use the “Dispute clarification” draft rather than a standard payment reminder.</div>}
        <div className="mt-4 flex flex-wrap gap-2">
          {f.status === 'open' ? (
            <>
              <Button size="sm" variant="primary" icon={<Check size={14} />} onClick={() => { setFollowup(f.id, { status: 'done', doneOn: TODAY }); toast('Follow-up marked complete') }}>Mark complete</Button>
              <Button size="sm" icon={<Clock size={14} />} onClick={() => { setFollowup(f.id, { due: addDays(f.due < TODAY ? TODAY : f.due, 3) }); toast('Snoozed 3 days') }}>Snooze 3 days</Button>
            </>
          ) : <Button size="sm" icon={<RotateCcw size={14} />} onClick={() => { setFollowup(f.id, { status: 'open', doneOn: undefined }); toast('Follow-up reopened') }}>Reopen</Button>}
          <Button size="sm" icon={<ExternalLink size={14} />} onClick={() => setOpenInvoice(i.id)}>Open invoice</Button>
        </div>
      </Card>
      <DraftAssistant invoiceId={i.id} onSent={() => setFollowup(f.id, { status: 'done', doneOn: TODAY })} />
      <Card><h4 className="mb-3 text-[13.5px] font-semibold">Contact history</h4><Timeline items={[...i.contacts].sort((a, b) => b.date.localeCompare(a.date)).map((x) => ({ id: x.id, tone: 'blue', title: <>{x.type}{x.outcome && <span className="font-normal text-mute"> · {x.outcome}</span>}</>, sub: x.summary, date: fmtDate(x.date) }))} /></Card>
    </div>
  )
}
