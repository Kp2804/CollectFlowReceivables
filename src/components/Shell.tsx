import { useMemo, useState, type ReactNode } from 'react'
import { LayoutDashboard, FileText, FolderKanban, Users, BellRing, Landmark, BarChart3, Settings, Bell, CalendarDays, Menu, HelpCircle, ChevronsUpDown, LogOut, UserRound, Building2, Keyboard } from 'lucide-react'
import { useApp, RANGES, type Page } from '../store'
import { Avatar, Badge, Button, MenuItem, Modal, Popover, SearchInput, Toasts } from './ui'
import { cx, fmtDate, relDay, usd } from '../lib/format'
import { outstandingOf } from '../lib/derive'

const NAV: { page: Page; label: string; icon: ReactNode }[] = [
  { page: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
  { page: 'invoices', label: 'Invoices', icon: <FileText size={17} /> },
  { page: 'projects', label: 'Projects', icon: <FolderKanban size={17} /> },
  { page: 'customers', label: 'Customers', icon: <Users size={17} /> },
  { page: 'followups', label: 'Follow-ups', icon: <BellRing size={17} /> },
  { page: 'retainage', label: 'Retainage', icon: <Landmark size={17} /> },
  { page: 'reports', label: 'Reports', icon: <BarChart3 size={17} /> },
  { page: 'settings', label: 'Settings', icon: <Settings size={17} /> },
]
const TITLES: Record<Page, string> = { overview: 'Overview', invoices: 'Invoices', projects: 'Projects', customers: 'Customers', followups: 'Follow-ups', retainage: 'Retainage', reports: 'Reports', settings: 'Settings' }

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-navy"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 5h8.5a3 3 0 010 6H6.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" /><path d="M8.5 8.5L6 11l2.5 2.5" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
      <span className="text-[16px] font-semibold tracking-tight">CollectFlow</span>
    </div>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { route, nav, invoices, followups, setHelp } = useApp()
  const todayCount = followups.filter((f) => f.status === 'open' && f.due === '2025-06-16').length
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between px-5"><Logo /><Badge tone="amber" dot={false}>DEMO</Badge></div>
      <nav className="flex-1 space-y-0.5 px-3 py-2">
        {NAV.map((n) => {
          const active = route.page === n.page
          return (
            <button key={n.page} onClick={() => { nav(n.page); onNavigate?.() }} className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors', active ? 'bg-slate-100 text-ink' : 'text-ink2 hover:bg-slate-50')}>
              <span className={active ? 'text-ink' : 'text-mute'}>{n.icon}</span>{n.label}
              {n.page === 'followups' && todayCount > 0 && <span className="ml-auto rounded-full bg-red-50 px-1.5 text-[11.5px] font-semibold text-red-700 tnum">{todayCount}</span>}
              {n.page === 'invoices' && <span className="ml-auto text-[11.5px] text-faint tnum">{invoices.filter((i) => outstandingOf(i) > 0).length}</span>}
            </button>
          )
        })}
      </nav>
      <div className="space-y-1 border-t border-line p-3">
        <button onClick={() => setHelp(true)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium text-ink2 hover:bg-slate-50"><HelpCircle size={17} className="text-mute" />Help & shortcuts</button>
        <button onClick={() => { nav('settings', undefined, { tab: 'company' }); onNavigate?.() }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-50">
          <span className="flex size-8 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-bold text-white">IM</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">Ironline Mechanical</span><span className="block text-[11.5px] text-mute">Company profile</span></span>
          <ChevronsUpDown size={14} className="text-faint" />
        </button>
        <div className="flex items-center gap-3 rounded-lg px-3 py-2"><Avatar name="Alex Morgan" size={32} /><span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">Alex Morgan</span><span className="block text-[11.5px] text-mute">Owner · Admin</span></span></div>
      </div>
    </div>
  )
}

function GlobalSearch() {
  const { invoices, customers, projects, nav, setOpenInvoice } = useApp()
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState(false)
  const res = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return null
    return {
      inv: invoices.filter((i) => i.id.toLowerCase().includes(s) || customers.find((c) => c.id === i.customerId)!.name.toLowerCase().includes(s)).slice(0, 5),
      cus: customers.filter((c) => (c.name + c.contact).toLowerCase().includes(s)).slice(0, 4),
      prj: projects.filter((p) => (p.name + p.number).toLowerCase().includes(s)).slice(0, 4),
    }
  }, [q, invoices, customers, projects])
  const done = () => { setQ(''); setFocus(false) }
  return (
    <div className="relative w-full max-w-md" onFocus={() => setFocus(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocus(false) }}>
      <SearchInput value={q} onChange={setQ} placeholder="Search invoices, customers, projects" />
      {focus && res && (
        <div className="absolute left-0 right-0 top-11 z-50 max-h-96 overflow-auto rounded-xl border border-line bg-white p-1.5 shadow-[0_8px_30px_rgba(16,34,74,0.14)]">
          {!res.inv.length && !res.cus.length && !res.prj.length && <p className="px-3 py-4 text-[13px] text-mute">No results for “{q}”.</p>}
          {res.inv.length > 0 && <p className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-faint">Invoices</p>}
          {res.inv.map((i) => <button key={i.id} onClick={() => { nav('invoices'); setOpenInvoice(i.id); done() }} className="flex w-full justify-between rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-slate-50"><span className="font-medium">{i.id}</span><span className="text-mute tnum">{usd(outstandingOf(i))}</span></button>)}
          {res.cus.length > 0 && <p className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-faint">Customers</p>}
          {res.cus.map((c) => <button key={c.id} onClick={() => { nav('customers', c.id); done() }} className="block w-full rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-slate-50">{c.name}</button>)}
          {res.prj.length > 0 && <p className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-faint">Projects</p>}
          {res.prj.map((p) => <button key={p.id} onClick={() => { nav('projects', p.id); done() }} className="flex w-full justify-between rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-slate-50"><span>{p.name}</span><span className="text-mute">{p.number}</span></button>)}
        </div>
      )}
    </div>
  )
}

function Notifications() {
  const { notifications, markNotificationsRead, readNotification, nav, setOpenInvoice } = useApp()
  const unread = notifications.filter((n) => !n.read).length
  return (
    <Popover align="right" width="w-[360px]" trigger={(_, t) => (
      <button onClick={t} aria-label="Notifications" className="relative flex size-9 items-center justify-center rounded-lg border border-line bg-white text-ink2 hover:bg-slate-50"><Bell size={16} />{unread > 0 && <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">{unread}</span>}</button>
    )}>
      {(close) => (
        <div>
          <div className="flex items-center justify-between px-3 py-2.5"><span className="text-[13.5px] font-semibold">Notifications</span><button className="text-[12.5px] font-medium text-ink2 hover:underline" onClick={markNotificationsRead}>Mark all read</button></div>
          <div className="max-h-96 overflow-auto">
            {notifications.map((n) => (
              <button key={n.id} onClick={() => { readNotification(n.id); close(); if (n.link.id && n.link.page === 'invoices') { nav('invoices'); setOpenInvoice(n.link.id) } else nav(n.link.page as Page, n.link.id, n.link.params) }} className="flex w-full gap-2.5 rounded-lg px-3 py-2.5 text-left hover:bg-slate-50">
                <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-red-500')} />
                <span><span className="block text-[13px] font-medium">{n.title}</span><span className="block text-[12.5px] text-mute">{n.body}</span><span className="mt-0.5 block text-[11.5px] text-faint">{relDay(n.when.slice(0, 10))}</span></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Popover>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const { route, range, setRange, nav, toast, toasts, help, setHelp } = useApp()
  const [mobile, setMobile] = useState(false)
  return (
    <div className="flex min-h-full">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] border-r border-line lg:block"><Sidebar /></aside>
      {mobile && (
        <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-ink/40" onClick={() => setMobile(false)} /><div className="absolute inset-y-0 left-0 w-[260px] shadow-2xl"><Sidebar onNavigate={() => setMobile(false)} /></div></div>
      )}
      <div className="min-w-0 flex-1 lg:pl-[240px]">
        <div className="flex h-7 items-center justify-center gap-2 bg-ink text-[12px] font-medium text-white/90"><span className="rounded bg-amber-400 px-1.5 text-[10.5px] font-bold text-ink">DEMO</span>Fictional data for Ironline Mechanical Services. No emails are sent and no accounting systems are connected.</div>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 sm:px-6">
          <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setMobile(true)} aria-label="Menu"><Menu size={19} /></button>
          <h1 className="hidden text-[16px] font-semibold tracking-tight md:block">{TITLES[route.page]}</h1>
          <div className="mx-auto flex min-w-0 flex-1 justify-center md:px-6"><GlobalSearch /></div>
          <Popover align="right" width="w-52" trigger={(_, t) => <button onClick={t} className="hidden h-9 items-center gap-2 rounded-lg border border-line bg-white px-3 text-[13px] font-medium hover:bg-slate-50 sm:flex"><CalendarDays size={15} className="text-mute" />{range.label}</button>}>
            {(close) => <>{RANGES.map((r) => <MenuItem key={r.key} active={r.key === range.key} onClick={() => { setRange(r); close(); toast(`Date filter: ${r.label}`, 'info') }}>{r.label}</MenuItem>)}<p className="border-t border-line px-2.5 py-2 text-[11.5px] text-mute">Applies to invoice dates on Invoices.</p></>}
          </Popover>
          <Notifications />
          <Popover align="right" width="w-60" trigger={(_, t) => <button onClick={t} className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100"><Avatar name="Alex Morgan" size={32} /></button>}>
            {(close) => <>
              <div className="px-2.5 py-2"><div className="text-[13px] font-semibold">Alex Morgan</div><div className="text-[12px] text-mute">alex@ironlinemech.example</div></div>
              <div className="my-1 h-px bg-line" />
              <MenuItem icon={<UserRound size={15} />} onClick={() => { close(); nav('settings', undefined, { tab: 'team' }) }}>Profile & team</MenuItem>
              <MenuItem icon={<Building2 size={15} />} onClick={() => { close(); nav('settings', undefined, { tab: 'company' }) }}>Company settings</MenuItem>
              <MenuItem icon={<Keyboard size={15} />} onClick={() => { close(); setHelp(true) }}>Help & shortcuts</MenuItem>
              <div className="my-1 h-px bg-line" />
              <MenuItem icon={<LogOut size={15} />} onClick={() => { close(); toast('Sign-out is disabled in the demo', 'info') }}>Sign out</MenuItem>
            </>}
          </Popover>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
      <Modal open={help} onClose={() => setHelp(false)} title="Help & shortcuts" sub="CollectFlow demo guide" width="max-w-md" footer={<Button variant="primary" onClick={() => setHelp(false)}>Got it</Button>}>
        <ul className="space-y-3 text-[13.5px] text-ink2">
          <li><b className="text-ink">Click any invoice</b> to open its drawer, where you can record payments, log follow-ups and draft reminders.</li>
          <li><b className="text-ink">Overview alerts</b> jump to pre-filtered lists.</li>
          <li><b className="text-ink">Follow-ups</b> contains the “Draft a follow-up” assistant. Drafts are never sent.</li>
          <li><b className="text-ink">Shared state:</b> recording a payment updates the dashboard, customers, projects and reports.</li>
          <li>Press <kbd className="rounded border border-line bg-slate-50 px-1.5 text-[12px]">Esc</kbd> to close drawers and dialogs.</li>
          <li className="text-mute">Today in this demo is {fmtDate('2025-06-16')}.</li>
        </ul>
      </Modal>
      <Toasts toasts={toasts} />
    </div>
  )
}
