import { useState } from 'react'
import { useApp } from '../store'
import type { Invoice, RetState } from '../data'
import { RET_STATUSES, retActionOf, retStatusOf, type RetStatus, type Tone } from '../lib/derive'
import { Badge, Button, Card, Empty, Field, KV, Modal, SearchInput, Select, TableWrap, Td, Th } from '../components/ui'
import { PageHeader } from '../components/PageHeader'
import { TODAY, daysBetween, fmtDate, usd } from '../lib/format'
import { monthLabel } from '../lib/dates'

export const retTone: Record<RetStatus, Tone> = { Held: 'slate', 'Approaching release': 'amber', Overdue: 'red', 'Release requested': 'blue', Disputed: 'purple', Released: 'green' }

export default function Retainage() {
  const { invoices, customers, projects, route, nav, setOpenInvoice } = useApp()
  const [status, setStatus] = useState<string>(route.params.status ?? 'all')
  const [proj, setProj] = useState('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const all = invoices.filter((i) => i.retainage > 0)
  const held = all.filter((i) => i.retState !== 'Released')
  const sumBy = (s: RetStatus) => all.filter((i) => retStatusOf(i) === s).reduce((a, i) => a + i.retainage, 0)
  const releasedMonth = all.filter((i) => i.retState === 'Released' && i.retReleasedOn?.startsWith(TODAY.slice(0, 7)))
  const list = all.filter((i) => (status === 'all' || retStatusOf(i) === status) && (proj === 'all' || i.projectId === proj) && (i.id + (customers.find((c) => c.id === i.customerId)?.name ?? 'Unknown') + (projects.find((p) => p.id === i.projectId)?.name ?? 'Unknown')).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.retRelease.localeCompare(b.retRelease))
  const M = ({ l, v, s, c }: { l: string; v: string; s: string; c?: string }) => <Card className="!p-4"><div className="text-[12.5px] text-mute">{l}</div><div className={`mt-1 text-[24px] font-semibold tracking-tight tnum ${c ?? ''}`}>{v}</div><div className="mt-0.5 text-[12.5px] text-mute">{s}</div></Card>
  const rec = all.find((i) => i.id === open)
  return (
    <div>
      <PageHeader title="Retainage" sub="Track what customers are holding back and when it should be released." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <M l="Total retainage outstanding" v={usd(held.reduce((s, i) => s + i.retainage, 0))} s={`${held.length} records`} />
        <M l="Approaching release" v={usd(sumBy('Approaching release'))} s="Within 45 days" c="text-amber-700" />
        <M l="Overdue retainage" v={usd(sumBy('Overdue'))} s="Past expected release" c="text-red-600" />
        <M l="Released this month" v={usd(releasedMonth.reduce((s, i) => s + i.retainage, 0))} s={`${releasedMonth.length} released in ${monthLabel(TODAY.slice(0, 7), true)}`} c="text-emerald-700" />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search retainage records" className="w-full sm:w-64" />
        <Select value={status} onChange={setStatus} label="Status" options={[{ value: 'all', label: 'All' }, ...RET_STATUSES.map((s) => ({ value: s, label: s }))]} />
        <Select value={proj} onChange={setProj} label="Project" width="w-72" options={[{ value: 'all', label: 'All' }, ...projects.map((p) => ({ value: p.id, label: p.name }))]} />
      </div>
      {list.length === 0 ? <Card pad={false}><Empty title="No retainage records match" /></Card> : (
        <TableWrap>
          <thead><tr><Th>Project</Th><Th>Customer</Th><Th>Original invoice</Th><Th right>Retainage %</Th><Th right>Amount</Th><Th>Expected release</Th><Th>Status</Th><Th>Next action</Th></tr></thead>
          <tbody>
            {list.map((i) => {
              const d = daysBetween(TODAY, i.retRelease), st = retStatusOf(i)
              return (
                <tr key={i.id} onClick={() => setOpen(i.id)} className="cursor-pointer hover:bg-slate-50/80">
                  <Td className="font-medium">{(projects.find((p) => p.id === i.projectId)?.name ?? 'Unknown')}</Td>
                  <Td>{(customers.find((c) => c.id === i.customerId)?.name ?? 'Unknown')}</Td>
                  <Td className="text-ink2">{i.id}</Td>
                  <Td right>{Math.round((i.retainage / i.amount) * 100)}%</Td>
                  <Td right className="font-semibold">{usd(i.retainage)}</Td>
                  <Td>{fmtDate(i.retRelease)}{i.retState !== 'Released' && <span className={`ml-2 text-[12px] ${d < 0 ? 'text-red-600' : 'text-mute'}`}>{d < 0 ? `${-d}d late` : `in ${d}d`}</span>}</Td>
                  <Td><Badge tone={retTone[st]}>{st}</Badge></Td>
                  <Td className="text-ink2">{retActionOf(i)}</Td>
                </tr>
              )
            })}
          </tbody>
        </TableWrap>
      )}
      <p className="mt-3 text-[12.5px] text-mute">{list.length} records · select a row to review or update its release status.</p>
      {rec && <RetModal i={rec} onClose={() => setOpen(null)} onInvoice={() => { setOpen(null); nav('retainage'); setOpenInvoice(rec.id) }} />}
    </div>
  )
}

function RetModal({ i, onClose, onInvoice }: { i: Invoice; onClose: () => void; onInvoice: () => void }) {
  const { customers, projects, updateRetainage } = useApp()
  const [s, setS] = useState<RetState>(i.retState)
  const st = retStatusOf(i)
  const opts: { value: RetState; label: string }[] = [{ value: 'Held', label: 'Held by customer' }, { value: 'Requested', label: 'Release requested' }, { value: 'Disputed', label: 'Disputed' }, { value: 'Released', label: 'Released (record receipt)' }]
  return (
    <Modal open onClose={onClose} width="max-w-lg" title={`Retainage · ${i.id}`} sub={(projects.find((p) => p.id === i.projectId)?.name ?? 'Unknown')}
      footer={<><Button onClick={onInvoice} className="mr-auto">View invoice</Button><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={s === i.retState || i.retState === 'Released'} onClick={() => { updateRetainage(i.id, s); onClose() }}>Update status</Button></>}>
      <dl className="grid grid-cols-2 gap-4">
        <KV k="Customer" v={(customers.find((c) => c.id === i.customerId)?.name ?? 'Unknown')} /><KV k="Current status" v={<Badge tone={retTone[st]}>{st}</Badge>} />
        <KV k="Retainage amount" v={usd(i.retainage)} /><KV k="Percentage of invoice" v={`${Math.round((i.retainage / i.amount) * 100)}% of ${usd(i.amount)}`} />
        <KV k="Expected release" v={fmtDate(i.retRelease)} /><KV k="Suggested action" v={retActionOf(i)} />
      </dl>
      {i.retState === 'Released' ? <p className="mt-5 rounded-lg bg-emerald-50 p-3 text-[13px] text-emerald-800">Released on {fmtDate(i.retReleasedOn)}. The receipt is in the invoice’s payment history.</p> : (
        <div className="mt-5"><Field label="Update status" hint={s === 'Released' ? `Recording this will add a ${usd(i.retainage)} payment to the invoice and to this month’s collections.` : undefined}>
          <Select value={s} onChange={setS} options={opts} className="w-full justify-between" width="w-full" /></Field></div>
      )}
    </Modal>
  )
}
