import { useState, type ReactNode } from 'react'
import { Database, Building2, Users, Bell, FileText, Globe, Plug, CreditCard, Upload, Plus } from 'lucide-react'
import { useApp, useDemoSetting } from '../store'
import { DRAFT_TYPES } from '../lib/drafts'
import { Avatar, Badge, Button, Card, CardHeader, Field, Modal, Progress, Select, TableWrap, Td, Th, inputCls } from '../components/ui'
import { PageHeader } from '../components/PageHeader'
import { TODAY, cx, fmtDate, usd } from '../lib/format'
import { addMonths } from '../lib/dates'

const SECTIONS = [
  { k: 'company', label: 'Company details', icon: <Building2 size={16} /> }, { k: 'team', label: 'Team members', icon: <Users size={16} /> },
  { k: 'notifications', label: 'Notifications', icon: <Bell size={16} /> }, { k: 'templates', label: 'Follow-up templates', icon: <FileText size={16} /> },
  { k: 'regional', label: 'Currency & region', icon: <Globe size={16} /> }, { k: 'integrations', label: 'Integrations', icon: <Plug size={16} /> },
  { k: 'billing', label: 'Subscription & billing', icon: <CreditCard size={16} /> }, { k: 'data', label: 'Demo data', icon: <Database size={16} /> },
]

export default function Settings() {
  const { route } = useApp()
  const [k, setK] = useState<string>(route.params.tab ?? 'company')
  return (
    <div>
      <PageHeader title="Settings" sub="Manage Ironline Mechanical Services’ workspace." />
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {SECTIONS.map((s) => <button key={s.k} onClick={() => setK(s.k)} className={cx('flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-[13.5px] font-medium', k === s.k ? 'bg-white text-ink ring-1 ring-line' : 'text-ink2 hover:bg-white/70')}><span className="text-mute">{s.icon}</span>{s.label}</button>)}
        </nav>
        <div className="max-w-3xl">
          {k === 'company' && <Company />}{k === 'team' && <Team />}{k === 'notifications' && <Notifs />}{k === 'templates' && <Templates />}{k === 'regional' && <Regional />}{k === 'integrations' && <Integrations />}{k === 'billing' && <Billing />}{k === 'data' && <DemoData />}
        </div>
      </div>
    </div>
  )
}

function Toggle({ on, onChange }: { on: boolean; onChange: (b: boolean) => void }) {
  return <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', on ? 'bg-emerald-500' : 'bg-slate-300')}><span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow transition-all', on ? 'left-[18px]' : 'left-0.5')} /></button>
}

function Company() {
  const { toast } = useApp()
  const [f, setF] = useDemoSetting('company', { name: 'Ironline Mechanical Services', trade: 'HVAC, Plumbing & Electrical', ein: '**-***4821', addr: '4200 Foundry Road, Suite 110', city: 'Chicago, IL 60609', phone: '(312) 555-0100', email: 'ar@ironlinemech.example', net: '30' })
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  return (
    <Card>
      <CardHeader title="Company details" sub="Shown on reminders and exported reports." action={<Badge tone="amber" dot={false}>DEMO</Badge>} />
      <div className="mb-5 flex items-center gap-4"><span className="flex size-14 items-center justify-center rounded-xl bg-slate-900 text-[18px] font-bold text-white">IM</span><Button size="sm" icon={<Upload size={14} />} onClick={() => toast('Logo upload is disabled in the demo', 'info')}>Upload logo</Button></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company name"><input className={inputCls} value={f.name} onChange={set('name')} /></Field>
        <Field label="Primary trade"><input className={inputCls} value={f.trade} onChange={set('trade')} /></Field>
        <Field label="Tax ID (masked)"><input className={inputCls} value={f.ein} readOnly /></Field>
        <Field label="Default payment terms"><select className={inputCls} value={f.net} onChange={set('net')}>{['15', '30', '45', '60'].map((n) => <option key={n} value={n}>Net {n}</option>)}</select></Field>
        <Field label="Street address"><input className={inputCls} value={f.addr} onChange={set('addr')} /></Field>
        <Field label="City, state, ZIP"><input className={inputCls} value={f.city} onChange={set('city')} /></Field>
        <Field label="Phone"><input className={inputCls} value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Accounts receivable email"><input className={inputCls} value={f.email} onChange={set('email')} /></Field>
      </div>
      <div className="mt-5 flex justify-end"><Button variant="primary" onClick={() => toast('Company details saved')}>Save changes</Button></div>
    </Card>
  )
}

function Team() {
  const { toast } = useApp()
  const [team, setTeam] = useDemoSetting('team', [{ n: 'Alex Morgan', e: 'alex@ironlinemech.example', r: 'Owner' }, { n: 'Jordan Lee', e: 'jordan@ironlinemech.example', r: 'AR Specialist' }, { n: 'Sam Okafor', e: 'sam@ironlinemech.example', r: 'Project Manager' }])
  const [inv, setInv] = useState(false), [email, setEmail] = useState(''), [role, setRole] = useState('AR Specialist')
  return (
    <Card pad={false}>
      <div className="p-5 pb-3"><CardHeader title="Team members" sub={`${team.length} members`} action={<Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => setInv(true)}>Invite member</Button>} /></div>
      <TableWrap className="rounded-none border-0 border-t"><thead><tr><Th>Member</Th><Th>Role</Th><Th></Th></tr></thead><tbody>
        {team.map((m, i) => (
          <tr key={m.e}><Td><div className="flex items-center gap-3"><Avatar name={m.n} /><div><div className="font-medium">{m.n}</div><div className="text-[12px] text-mute">{m.e}</div></div></div></Td>
            <Td>{m.r === 'Owner' ? <Badge tone="slate" dot={false}>Owner</Badge> : <select className="rounded-md border border-line bg-white px-2 py-1 text-[13px]" value={m.r} onChange={(e) => { setTeam(team.map((x, j) => (j === i ? { ...x, r: e.target.value } : x))); toast('Role updated') }}>{['Admin', 'AR Specialist', 'Project Manager', 'Viewer'].map((r) => <option key={r}>{r}</option>)}</select>}</Td>
            <Td right>{m.r !== 'Owner' && <Button size="sm" variant="ghost" onClick={() => { setTeam(team.filter((_, j) => j !== i)); toast(`${m.n} removed`) }}>Remove</Button>}</Td></tr>
        ))}</tbody></TableWrap>
      <Modal open={inv} onClose={() => setInv(false)} title="Invite team member" sub="Demo: no invitation email is sent." width="max-w-md" footer={<><Button onClick={() => setInv(false)}>Cancel</Button><Button variant="primary" disabled={!email.includes('@')} onClick={() => { setTeam([...team, { n: email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), e: email, r: role }]); setEmail(''); setInv(false); toast('Invitation recorded (not sent)') }}>Add member</Button></>}>
        <div className="space-y-4"><Field label="Work email"><input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" /></Field><Field label="Role"><select className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}>{['Admin', 'AR Specialist', 'Project Manager', 'Viewer'].map((r) => <option key={r}>{r}</option>)}</select></Field></div>
      </Modal>
    </Card>
  )
}

function Notifs() {
  const { toast } = useApp()
  const items = [['Daily digest of follow-ups due', 'Every weekday at 7:00 AM', true], ['Payment received', 'When a payment is recorded', true], ['Broken payment promise', 'When a promised date passes unpaid', true], ['Retainage approaching release', '45 days before expected release', true], ['Dispute status changes', 'Opened, updated or resolved', false], ['Weekly receivables summary', 'Mondays at 8:00 AM', false]] as const
  const [s, setS] = useDemoSetting('notificationPreferences', items.map((i) => i[2] as boolean))
  return (
    <Card>
      <CardHeader title="Notification preferences" sub="Choose what CollectFlow tells you about. Delivery is simulated in the demo." />
      <ul className="divide-y divide-line">{items.map((it, i) => <li key={it[0]} className="flex items-center justify-between gap-4 py-3.5"><div><div className="text-[13.5px] font-medium">{it[0]}</div><div className="text-[12.5px] text-mute">{it[1]}</div></div><Toggle on={s[i]} onChange={(b) => { setS(s.map((x, j) => (j === i ? b : x))); toast(`${it[0]} ${b ? 'on' : 'off'}`, 'info') }} /></li>)}</ul>
    </Card>
  )
}

function Templates() {
  const { toast } = useApp()
  const [t, setT] = useDemoSetting<Record<string, string>>('templates', Object.fromEntries(DRAFT_TYPES.map((d) => [d.value, `Tone: ${d.hint}.\nAlways include customer name, invoice reference, outstanding amount and due date. Never mention legal action or fees.`])))
  const [sel, setSel] = useState(DRAFT_TYPES[0].value as string)
  return (
    <Card>
      <CardHeader title="Follow-up templates" sub="Guidance used by the Draft a follow-up assistant." />
      <div className="mb-4 flex flex-wrap gap-1.5">{DRAFT_TYPES.map((d) => <button key={d.value} onClick={() => setSel(d.value)} className={cx('rounded-lg border px-3 py-1.5 text-[13px] font-medium', sel === d.value ? 'border-navy bg-slate-50' : 'border-line text-ink2 hover:bg-slate-50')}>{d.label}</button>)}</div>
      <textarea rows={7} value={t[sel]} onChange={(e) => setT({ ...t, [sel]: e.target.value })} className="w-full rounded-lg border border-line p-3 text-[13.5px] outline-none focus:ring-2 focus:ring-navy/10" />
      <div className="mt-3 flex items-center justify-between"><span className="text-[12.5px] text-mute">Placeholders such as {'{customer}'}, {'{invoice}'} and {'{amount}'} are filled automatically.</span><Button variant="primary" onClick={() => toast('Template saved')}>Save template</Button></div>
    </Card>
  )
}

function Regional() {
  const { toast } = useApp()
  const [c, setC] = useDemoSetting('currency', 'USD'), [d, setD] = useDemoSetting('dateFormat', 'MM/DD/YYYY'), [tz, setTz] = useDemoSetting('timezone', 'America/Chicago'), [fy, setFy] = useDemoSetting('fiscalYear', 'January')
  const opt = (a: string[]) => a.map((x) => ({ value: x, label: x }))
  return (
    <Card>
      <CardHeader title="Currency and regional settings" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Currency"><Select value={c} onChange={setC} options={opt(['USD', 'CAD'])} className="w-full justify-between" width="w-full" /></Field>
        <Field label="Date format"><Select value={d} onChange={setD} options={opt(['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'])} className="w-full justify-between" width="w-full" /></Field>
        <Field label="Time zone"><Select value={tz} onChange={setTz} options={opt(['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'])} className="w-full justify-between" width="w-full" /></Field>
        <Field label="Fiscal year starts"><Select value={fy} onChange={setFy} options={opt(['January', 'April', 'July', 'October'])} className="w-full justify-between" width="w-full" /></Field>
      </div>
      <div className="mt-5 flex justify-end"><Button variant="primary" onClick={() => toast('Regional settings saved')}>Save changes</Button></div>
    </Card>
  )
}

function Integrations() {
  const { toast, setImportOpen } = useApp()
  const [notify, setNotify] = useDemoSetting<Record<string, boolean>>('integrationInterest', { 'QuickBooks Online': false, Xero: false })
  const L = (n: string, d: string, c: string) => (
    <li key={n} className="flex items-center gap-4 py-4"><span className={cx('flex size-10 items-center justify-center rounded-lg text-[13px] font-bold text-white', c)}>{n.slice(0, 2)}</span>
      <div className="flex-1"><div className="flex items-center gap-2 text-[14px] font-semibold">{n}<Badge tone="amber" dot={false}>Coming soon</Badge></div><div className="text-[12.5px] text-mute">{d}</div></div>
      <Button size="sm" disabled={notify[n]} onClick={() => { setNotify({ ...notify, [n]: true }); toast(`We’ll let you know when ${n} is available`) }}>{notify[n] ? 'You’re on the list' : 'Notify me'}</Button></li>
  )
  return (
    <Card>
      <CardHeader title="Accounting integrations" sub="No accounting system is connected in this demo." />
      <ul className="divide-y divide-line">
        {L('QuickBooks Online', 'Sync invoices and payments automatically.', 'bg-emerald-600')}
        {L('Xero', 'Import receivables and reconcile payments.', 'bg-sky-600')}
        <li className="flex items-center gap-4 py-4"><span className="flex size-10 items-center justify-center rounded-lg bg-slate-700 text-[13px] font-bold text-white">CSV</span><div className="flex-1"><div className="text-[14px] font-semibold">CSV import</div><div className="text-[12.5px] text-mute">Available now. Map a CSV with invoice, customer, project, date, due date and amount fields. Imports stay in this browser demo.</div></div><Button size="sm" onClick={() => setImportOpen(true)}>Import invoices</Button></li>
      </ul>
    </Card>
  )
}

function Billing() {
  const { toast, invoices } = useApp()
  const invoiceCount = invoices.length
  const [pm, setPm] = useState(false)
  const m0 = TODAY.slice(0, 7)
  const inv: [string, string, number][] = [1, 2, 3].map((n) => { const k = addMonths(m0, -(n - 1)); return [`INV-${k.replace('-', '').slice(2)}`, fmtDate(k + '-01'), 149] })
  const renew = fmtDate(addMonths(m0, 1) + '-01')
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Subscription" action={<Badge tone="amber" dot={false}>DEMO PLAN</Badge>} />
        <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="text-[22px] font-semibold tracking-tight">Growth <span className="text-[15px] font-medium text-mute">$149 / month</span></div><p className="text-[13px] text-mute">Renews {renew}. Demo billing: no charges are made.</p></div><div className="flex gap-2"><Button onClick={() => toast('Plan comparison is disabled in the demo', 'info')}>Change plan</Button><Button onClick={() => setPm(true)}>Payment method</Button></div></div>
        <div className="mt-5 space-y-3">
          {[['Active invoices', invoiceCount, 500], ['Team seats', 3, 5], ['AI follow-up drafts this month', 41, 200]].map(([l, u, m]) => <div key={l as string}><div className="mb-1 flex justify-between text-[12.5px]"><span className="text-mute">{l}</span><b className="tnum">{u} / {m}</b></div><Progress value={((u as number) / (m as number)) * 100} tone="bg-navy" /></div>)}
        </div>
      </Card>
      <Card pad={false}><div className="p-5 pb-3"><CardHeader title="Billing history" /></div>
        <TableWrap className="rounded-none border-0 border-t"><thead><tr><Th>Invoice</Th><Th>Date</Th><Th right>Amount</Th><Th right></Th></tr></thead><tbody>{inv.map((r) => <tr key={r[0]}><Td className="font-medium">{r[0]}</Td><Td>{r[1]}</Td><Td right>{usd(r[2])}</Td><Td right><Button size="sm" variant="ghost" onClick={() => toast(`${r[0]} download simulated`, 'info')}>Download</Button></Td></tr>)}</tbody></TableWrap></Card>
      <Modal open={pm} onClose={() => setPm(false)} title="Payment method" width="max-w-sm" footer={<Button variant="primary" onClick={() => setPm(false)}>Close</Button>}><p className="text-[13.5px] text-ink2">Visa ending 4242 (demo). Card details are not collected or stored in this prototype.</p></Modal>
    </div>
  )
}

function DemoData() {
  const { resetDemo } = useApp()
  const [ask, setAsk] = useState(false)
  return (
    <Card>
      <CardHeader title="Demo data" sub="CollectFlow is a prototype. Everything here is fictional and stored only in this browser." action={<Badge tone="amber" dot={false}>DEMO</Badge>} />
      <p className="text-[13.5px] leading-relaxed text-ink2">Payments, follow-ups, activity, notes, promises, disputes, owners, retainage changes, imported invoices, notification read state, settings and milestone edits persist in local browser storage so they survive a refresh. Resetting removes those changes and restores the original fictional dataset. No backend, accounting system or email service is involved.</p>
      <div className="mt-5"><Button variant="danger" onClick={() => setAsk(true)}>Reset demo data</Button></div>
      <Modal open={ask} onClose={() => setAsk(false)} title="Reset demo data?" width="max-w-sm" footer={<><Button onClick={() => setAsk(false)}>Cancel</Button><Button variant="primary" onClick={() => { setAsk(false); resetDemo() }}>Reset</Button></>}>
        <p className="text-[13.5px] text-ink2">All changes you made in this browser will be discarded.</p>
      </Modal>
    </Card>
  )
}
