import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type SetStateAction } from 'react'
import { seedActivity, seedFollowups, seedInvoices, seedNotes, customers, projects, type Activity, type Followup, type Invoice, type Note, type RetState } from './data'
import { todayISO, rangeStart, isValidISO, type RangeKey } from './lib/dates'
import { usd } from './lib/format'
import { outstandingOf, validatePayment, validateRetainageRelease, validateInvoice, round2, type Status } from './lib/derive'
import { buildNotices } from './lib/notifications'

export type Page = 'overview' | 'invoices' | 'projects' | 'customers' | 'followups' | 'retainage' | 'reports' | 'settings'
export type Route = { page: Page; id?: string; params: Record<string, any>; nonce: number }
export type Range = { key: RangeKey; label: string; from: string }
export const RANGES: Range[] = [
  { key: 'ytd', label: 'Year to date', from: rangeStart('ytd') },
  { key: '90', label: 'Last 90 days', from: rangeStart('90') },
  { key: '30', label: 'Last 30 days', from: rangeStart('30') },
  { key: 'month', label: 'This month', from: rangeStart('month') },
  { key: 'all', label: 'All time', from: rangeStart('all') },
]
type Toast = { id: number; text: string; tone?: 'ok' | 'info' | 'error' }
export type DraftTarget = { invoiceId: string } | null
export type AppNotification = { id: string; title: string; body: string; read: boolean; link: { page: string; id?: string; params?: Record<string, unknown> } }

type Ctx = {
  route: Route; nav: (page: Page, id?: string, params?: Record<string, any>) => void
  invoices: Invoice[]; followups: Followup[]; activity: Activity[]; notifications: AppNotification[]
  notes: Record<string, Note[]>; addNote: (key: string, text: string) => void
  customers: typeof customers; projects: typeof projects
  range: Range; setRange: (r: Range) => void
  openInvoice: string | null; setOpenInvoice: (id: string | null) => void
  draft: DraftTarget; setDraft: (d: DraftTarget) => void
  importOpen: boolean; setImportOpen: (b: boolean) => void
  addOpen: boolean; setAddOpen: (b: boolean) => void
  scheduleFor: { invoiceId?: string } | null; setScheduleFor: (s: { invoiceId?: string } | null) => void
  help: boolean; setHelp: (b: boolean) => void
  toast: (text: string, tone?: 'ok' | 'info' | 'error') => void; toasts: Toast[]
  recordPayment: (id: string, amount: number, method: string, ref: string, date?: string) => boolean
  logFollowUp: (id: string, type: 'Email' | 'Call' | 'Text' | 'Meeting', summary: string, outcome?: string, nextDate?: string) => boolean
  scheduleFollowup: (id: string, date: string, channel: Followup['channel'], action: string) => boolean
  updateStatus: (id: string, s: Status, reason?: string) => void
  setPromise: (id: string, date: string, amount: number, note: string) => void
  setPromiseStatus: (id: string, s: 'Kept' | 'Broken' | 'Pending') => void
  setFollowup: (fid: string, patch: Partial<Followup>) => void
  updateRetainage: (id: string, s: RetState) => void
  addInvoices: (list: Invoice[], source: 'csv' | 'manual') => number
  markNotificationsRead: () => void; readNotification: (id: string) => void
  setOwner: (id: string, owner: string) => void
  resetDemo: () => void
  preferences: Record<string, unknown>
  setPreference: (key: string, value: unknown) => void
}
const AppCtx = createContext<Ctx>(null as any)
export const useApp = () => useContext(AppCtx)

const KEY = 'collectflow-demo-v2'
type Saved = { invoices: Invoice[]; followups: Followup[]; activity: Activity[]; notes: Record<string, Note[]>; read: string[]; preferences: Record<string, unknown> }
const fresh = (): Saved => structuredClone({ invoices: seedInvoices, followups: seedFollowups, activity: seedActivity, notes: seedNotes, read: [], preferences: {} })
const obj = (v: any) => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = (v: any) => typeof v === 'string'
const strings = (v: any, keys: string[]) => obj(v) && keys.every((k) => str(v[k]))
const unique = (a: { id: string }[]) => new Set(a.map((x) => x.id.toLowerCase())).size === a.length
/** Validate every nested record used by rendering; never trust an array check alone. */
export function validSaved(s: any): boolean {
  if (!obj(s) || !Array.isArray(s.invoices) || !Array.isArray(s.followups) || !Array.isArray(s.activity) || !obj(s.notes) || !Array.isArray(s.read) || !s.read.every(str)) return false
  const invoicesOK = s.invoices.every((i: any) => {
    if (!strings(i, ['id', 'customerId', 'projectId', 'date', 'due', 'terms', 'retRelease', 'retState', 'owner']) || validateInvoice(i, [], customers, projects)) return false
    if (!['Held', 'Requested', 'Released', 'Disputed'].includes(i.retState)) return false
    if (i.retReleasedOn !== undefined && (!str(i.retReleasedOn) || !isValidISO(i.retReleasedOn) || i.retReleasedOn < i.date || i.retReleasedOn > todayISO())) return false
    if (i.retState === 'Released' && !i.retReleasedOn) return false
    if (!Array.isArray(i.payments) || !i.payments.every((p: any) => strings(p, ['id', 'date', 'method', 'ref']) && isValidISO(p.date) && p.date >= i.date && p.date <= todayISO() && Number.isFinite(p.amount) && p.amount > 0 && (p.retainage === undefined || typeof p.retainage === 'boolean')) || !unique(i.payments)) return false
    if (round2(i.payments.reduce((n: number, p: any) => n + p.amount, 0)) > round2(i.amount - (i.retState === 'Released' ? 0 : i.retainage))) return false
    if (!Array.isArray(i.contacts) || !i.contacts.every((c: any) => strings(c, ['id', 'date', 'type', 'summary', 'by']) && isValidISO(c.date) && ['Email', 'Call', 'Text', 'Meeting'].includes(c.type))) return false
    if (i.promise && !(strings(i.promise, ['date', 'note', 'status']) && isValidISO(i.promise.date) && Number.isFinite(i.promise.amount) && i.promise.amount > 0 && ['Pending', 'Kept', 'Broken'].includes(i.promise.status))) return false
    if (i.dispute && !(strings(i.dispute, ['reason', 'openedOn', 'status', 'owner']) && isValidISO(i.dispute.openedOn) && Number.isFinite(i.dispute.amountDisputed) && i.dispute.amountDisputed >= 0 && ['Open', 'Under review', 'Resolved'].includes(i.dispute.status))) return false
    return true
  })
  if (!invoicesOK || !unique(s.invoices)) return false
  const ids = new Set(s.invoices.map((i: Invoice) => i.id))
  return s.followups.every((f: any) => strings(f, ['id', 'invoiceId', 'due', 'status', 'channel', 'action']) && ids.has(f.invoiceId) && isValidISO(f.due) && ['open', 'done'].includes(f.status) && ['Email', 'Call', 'Text'].includes(f.channel) && (f.doneOn === undefined || (str(f.doneOn) && isValidISO(f.doneOn))))
    && unique(s.followups)
    && s.activity.every((a: any) => strings(a, ['id', 'kind', 'text', 'sub', 'when']) && ['payment', 'import', 'followup', 'promise', 'dispute'].includes(a.kind) && isValidISO(a.when.slice(0, 10)) && (!a.link || (strings(a.link, ['page']) && (a.link.id === undefined || str(a.link.id)))))
    && Object.values(s.notes).every((notes: any) => Array.isArray(notes) && notes.every((n: any) => strings(n, ['id', 'by', 'date', 'text']) && isValidISO(n.date)))
    && (s.preferences === undefined || obj(s.preferences))
}
function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      if (validSaved(s)) return { ...s, preferences: s.preferences ?? {} }
    }
  } catch { /* ignore corrupt storage */ }
  return fresh()
}

export function AppProvider({ children }: { children: ReactNode }) {
  const TODAY = todayISO()
  const init = useMemo(load, [])
  const [route, setRoute] = useState<Route>({ page: 'overview', params: {}, nonce: 0 })
  const [invoices, setInvoices] = useState(init.invoices)
  // Keep the save boundary current even for two actions before React's next render.
  const invoicesRef = useRef(invoices)
  const saveInvoices = (next: Invoice[]) => { invoicesRef.current = next; setInvoices(next) }
  const [followups, setFollowups] = useState(init.followups)
  const [activity, setActivity] = useState(init.activity)
  const [notes, setNotes] = useState(init.notes)
  const [read, setRead] = useState<string[]>(init.read)
  const [preferences, setPreferences] = useState(init.preferences)
  const [rangeKey, setRangeKey] = useState(RANGES[0].key)
  const range = { ...RANGES.find((r) => r.key === rangeKey)!, from: rangeStart(rangeKey, TODAY) }
  const setRange = (r: Range) => setRangeKey(r.key)
  const [openInvoice, setOpenInvoice] = useState<string | null>(null)
  const [draft, setDraft] = useState<DraftTarget>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [help, setHelp] = useState(false)
  const [scheduleFor, setScheduleFor] = useState<{ invoiceId?: string } | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ invoices, followups, activity, notes, read, preferences })) } catch { /* storage full or unavailable */ }
  }, [invoices, followups, activity, notes, read, preferences])

  const nav = useCallback((page: Page, id?: string, params: Record<string, any> = {}) => {
    setRoute((r) => ({ page, id, params, nonce: r.nonce + 1 }))
    setOpenInvoice(null)
    window.scrollTo({ top: 0 })
  }, [])
  const toast = useCallback((text: string, tone: 'ok' | 'info' | 'error' = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])
  const log = useCallback((a: Omit<Activity, 'id' | 'when'>) => {
    const t = new Date()
    setActivity((x) => [{ ...a, id: 'a' + Date.now() + Math.random(), when: `${TODAY}T${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` }, ...x])
  }, [])
  const upd = (id: string, fn: (i: Invoice) => Invoice) => saveInvoices(invoicesRef.current.map((i) => (i.id === id ? fn(i) : i)))
  const find = (id: string) => invoicesRef.current.find((i) => i.id === id)
  const cname = (id: string) => customers.find((c) => c.id === find(id)?.customerId)?.name ?? 'customer'
  const uid = () => Math.random().toString(36).slice(2, 9)
  /** Open follow-ups on a fully collected invoice are closed automatically. */
  const closeIfPaid = (id: string) => setFollowups((f) => f.map((x) => (x.invoiceId === id && x.status === 'open' ? { ...x, status: 'done' as const, doneOn: TODAY, action: x.action + ' (closed: invoice fully collected)' } : x)))

  const notices = useMemo(() => buildNotices(invoices, followups, (i) => customers.find((c) => c.id === i.customerId)?.name ?? 'Customer'), [invoices, followups])
  const notifications = useMemo(() => notices.map((n) => ({ ...n, read: read.includes(n.id) })), [notices, read])

  const value: Ctx = {
    route, nav, invoices, followups, activity, notifications, notes, customers, projects, range, setRange, openInvoice, setOpenInvoice, draft, setDraft,
    importOpen, setImportOpen, addOpen, setAddOpen, scheduleFor, setScheduleFor, help, setHelp, toast, toasts,
    addNote: (key, text) => setNotes((n) => ({ ...n, [key]: [{ id: uid(), by: 'Alex Morgan', date: TODAY, text }, ...(n[key] ?? [])] })),
    recordPayment: (id, amount, method, ref, date = TODAY) => {
      const inv = find(id)
      if (!inv) { toast('Invoice not found', 'error'); return false }
      const amt = round2(amount)
      const err = validatePayment(inv, amount, date, method, ref)
      if (err) { toast(err, 'error'); return false }
      upd(id, (i) => ({
        ...i, payments: [...i.payments, { id: 'pay-' + uid(), date, amount: amt, method, ref: ref.trim(), by: 'Alex Morgan' }],
        promise: i.promise && i.promise.status === 'Pending' && amt >= i.promise.amount ? { ...i.promise, status: 'Kept' } : i.promise,
      }))
      if (round2(outstandingOf(inv) - amt) <= 0) closeIfPaid(id)
      log({ kind: 'payment', text: `Payment received: ${usd(amt, { cents: amt % 1 !== 0 })} from ${cname(id)}`, sub: `${id} · ${method}${ref ? ' ' + ref : ''}`, link: { page: 'invoices', id } })
      toast(`Recorded ${usd(amt, { cents: amt % 1 !== 0 })} against ${id}`)
      return true
    },
    logFollowUp: (id, type, summary, outcome, nextDate) => {
      if (!find(id)) { toast('Invoice not found', 'error'); return false }
      if (nextDate && (!isValidISO(nextDate) || nextDate < TODAY)) { toast('Next follow-up must be today or later', 'error'); return false }
      upd(id, (i) => ({ ...i, contacts: [...i.contacts, { id: 'ct-' + uid(), date: TODAY, type, summary, by: 'Alex Morgan', outcome }] }))
      setFollowups((f) => {
        const done = f.map((x) => (x.invoiceId === id && x.status === 'open' && x.due <= TODAY ? { ...x, status: 'done' as const, doneOn: TODAY } : x))
        return nextDate ? [...done, { id: 'f' + uid(), invoiceId: id, due: nextDate, status: 'open', channel: type === 'Meeting' ? 'Call' : type, action: 'Scheduled follow-up after ' + type.toLowerCase() + ' contact' }] : done
      })
      log({ kind: 'followup', text: `Follow-up recorded with ${cname(id)}`, sub: `${id} · ${type} by Alex Morgan`, link: { page: 'invoices', id } })
      toast('Follow-up logged' + (nextDate ? ' and next one scheduled' : ''))
      return true
    },
    scheduleFollowup: (id, date, channel, action) => {
      const inv = find(id)
      if (!inv) { toast('Choose a valid invoice', 'error'); return false }
      if (!isValidISO(date) || date < TODAY) { toast('Choose today or a future date', 'error'); return false }
      if (date < inv.date) { toast('Follow-up cannot precede the invoice date', 'error'); return false }
      if (outstandingOf(inv) <= 0) { toast('This invoice is fully collected; no follow-up needed', 'error'); return false }
      setFollowups((f) => [...f, { id: 'f' + uid(), invoiceId: id, due: date, status: 'open', channel, action: action.trim() || 'Follow up on outstanding balance' }])
      log({ kind: 'followup', text: `Follow-up scheduled with ${cname(id)}`, sub: `${id} · ${channel} · ${date}`, link: { page: 'followups' } })
      toast(`Follow-up scheduled for ${date === TODAY ? 'today' : date}`)
      return true
    },
    updateStatus: (id, s, reason) => {
      const inv = find(id)
      if (!inv) return
      if (s === 'Disputed') {
        if (outstandingOf(inv) <= 0) { toast('Only invoices with a balance can be disputed', 'error'); return }
        upd(id, (i) => ({ ...i, dispute: { reason: reason?.trim() || 'Customer has raised a query on this invoice.', openedOn: TODAY, status: 'Open', owner: i.owner, amountDisputed: outstandingOf(i) } }))
        log({ kind: 'dispute', text: 'Dispute status changed to Open', sub: `${id} · ${cname(id)}`, link: { page: 'invoices', id } })
      } else if (s === 'Paid') {
        const o = outstandingOf(inv)
        if (o > 0 && value.recordPayment(id, o, 'Manual', 'Marked as paid')) upd(id, (i) => ({ ...i, dispute: i.dispute ? { ...i.dispute, status: 'Resolved' } : i.dispute }))
        return
      } else if (inv.dispute && inv.dispute.status !== 'Resolved') {
        upd(id, (i) => ({ ...i, dispute: { ...i.dispute!, status: 'Resolved' } }))
        log({ kind: 'dispute', text: 'Dispute status changed to Resolved', sub: `${id} · ${cname(id)}`, link: { page: 'invoices', id } })
      } else if (s === 'Partially paid' || s === 'Overdue' || s === 'Current' || s === 'Due soon') {
        toast(`${s} is calculated from dates and payments, so it can’t be set manually`, 'info'); return
      }
      toast(`${id} updated`)
    },
    setPromise: (id, date, amount, note) => {
      const inv = find(id)
      if (!inv) return
      if (!isValidISO(date) || date < TODAY) { toast('Promise date must be today or later', 'error'); return }
      if (!(amount > 0) || amount > outstandingOf(inv)) { toast(`Promise must be between $1 and ${usd(outstandingOf(inv))}`, 'error'); return }
      upd(id, (i) => ({ ...i, promise: { date, amount, note, status: 'Pending' } }))
      log({ kind: 'promise', text: `Payment promise updated for ${cname(id)}`, sub: `${id} · ${usd(amount)} by ${date}`, link: { page: 'invoices', id } })
      toast('Payment promise saved')
    },
    setPromiseStatus: (id, s) => { upd(id, (i) => (i.promise ? { ...i, promise: { ...i.promise, status: s } } : i)); toast(`Promise marked ${s.toLowerCase()}`) },
    setFollowup: (fid, patch) => setFollowups((f) => f.map((x) => (x.id === fid ? { ...x, ...patch } : x))),
    updateRetainage: (id, s) => {
      const inv = find(id)
      if (!inv || inv.retState === 'Released') return
      if (s === 'Released') {
        const err = validateRetainageRelease(inv, TODAY)
        if (err) { toast(err, 'error'); return }
        const released: Invoice = { ...inv, retState: 'Released', retReleasedOn: TODAY, payments: [...inv.payments, { id: 'pay-' + uid(), date: TODAY, amount: inv.retainage, method: 'ACH', ref: 'Retainage release', by: 'Alex Morgan', retainage: true }] }
        upd(id, () => released)
        if (outstandingOf(released) <= 0) closeIfPaid(id)
        log({ kind: 'payment', text: `Retainage released: ${usd(inv.retainage)} from ${cname(id)}`, sub: `${id} · Marked released`, link: { page: 'retainage' } })
      } else {
        upd(id, (i) => ({ ...i, retState: s }))
        log({ kind: 'followup', text: `Retainage status changed to ${s}`, sub: id, link: { page: 'retainage' } })
      }
      toast('Retainage status updated')
    },
    addInvoices: (list, source) => {
      const valid: Invoice[] = []
      for (const [row, i] of list.entries()) {
        const err = validateInvoice(i, [...invoicesRef.current, ...valid], customers, projects)
        if (err || i.payments.length || i.contacts.length || i.retState !== 'Held') { toast(`Row ${row + 1} (${i.id}): ${err || 'New invoices cannot contain existing receipts or contact history.'} Nothing was imported.`, 'error'); return 0 }
        valid.push(i)
      }
      if (!valid.length) { toast('No valid invoices to add', 'error'); return 0 }
      saveInvoices([...invoicesRef.current, ...valid])
      log({ kind: 'import', text: source === 'csv' ? `${valid.length} invoice${valid.length > 1 ? 's' : ''} imported from CSV` : `Invoice ${valid[0].id} added`, sub: 'By Alex Morgan · local prototype data', link: { page: 'invoices' } })
      toast(source === 'csv' ? `${valid.length} invoices imported (local demo data, not synced anywhere)` : `Invoice ${valid[0].id} created`)
      return valid.length
    },
    markNotificationsRead: () => setRead((r) => [...new Set([...r, ...notices.map((n) => n.id)])]),
    readNotification: (id) => setRead((r) => (r.includes(id) ? r : [...r, id])),
    setOwner: (id, owner) => { upd(id, (i) => ({ ...i, owner })); toast(`Responsible person set to ${owner}`) },
    preferences, setPreference: (key, value) => setPreferences((p) => ({ ...p, [key]: value })),
    resetDemo: () => {
      try { localStorage.removeItem(KEY) } catch { /* ignore */ }
      const f = fresh()
      saveInvoices(f.invoices); setFollowups(f.followups); setActivity(f.activity); setNotes(f.notes); setRead([]); setPreferences({}); setRange(RANGES[0]); setOpenInvoice(null)
      setDraft(null); setScheduleFor(null); setImportOpen(false); setAddOpen(false)
      nav('overview'); toast('Demo data restored to the original fictional dataset')
    },
  }
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

/** Persist UI-editable demo preferences in the same resettable store, with shape-safe defaults. */
export function useDemoSetting<T>(key: string, initial: T): [T, (next: SetStateAction<T>) => void] {
  const { preferences, setPreference } = useApp()
  const matches = (v: any, sample: any): boolean => Array.isArray(sample)
    ? Array.isArray(v) && v.every((x) => sample.length === 0 || matches(x, sample[0]))
    : obj(sample) ? obj(v) && Object.keys(sample).every((k) => matches(v[k], sample[k]))
    : typeof v === typeof sample
  const value = matches(preferences[key], initial) ? preferences[key] as T : initial
  return [value, (next) => setPreference(key, typeof next === 'function' ? (next as (v: T) => T)(value) : next)]
}
