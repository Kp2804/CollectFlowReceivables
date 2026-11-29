import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { seedActivity, seedFollowups, seedInvoices, seedNotes, seedNotifications, customers, projects, COLLECTED_THIS_MONTH_BASE, type Activity, type Followup, type Invoice, type Note, type Notification, type RetState } from './data'
import { TODAY, addDays, usd } from './lib/format'
import { outstandingOf, type Status } from './lib/derive'

export type Page = 'overview' | 'invoices' | 'projects' | 'customers' | 'followups' | 'retainage' | 'reports' | 'settings'
export type Route = { page: Page; id?: string; params: Record<string, any>; nonce: number }
export type Range = { key: string; label: string; from: string }
export const RANGES: Range[] = [
  { key: 'ytd', label: 'Year to date', from: '2025-01-01' },
  { key: '90', label: 'Last 90 days', from: addDays(TODAY, -90) },
  { key: '30', label: 'Last 30 days', from: addDays(TODAY, -30) },
  { key: 'month', label: 'This month', from: '2025-06-01' },
  { key: 'all', label: 'All time', from: '2000-01-01' },
]
type Toast = { id: number; text: string; tone?: 'ok' | 'info' }
export type DraftTarget = { invoiceId: string } | null

type Ctx = {
  route: Route; nav: (page: Page, id?: string, params?: Record<string, any>) => void
  invoices: Invoice[]; followups: Followup[]; activity: Activity[]; notifications: Notification[]
  notes: Record<string, Note[]>; addNote: (key: string, text: string) => void
  customers: typeof customers; projects: typeof projects
  range: Range; setRange: (r: Range) => void
  openInvoice: string | null; setOpenInvoice: (id: string | null) => void
  draft: DraftTarget; setDraft: (d: DraftTarget) => void
  importOpen: boolean; setImportOpen: (b: boolean) => void
  addOpen: boolean; setAddOpen: (b: boolean) => void
  help: boolean; setHelp: (b: boolean) => void
  toast: (text: string, tone?: 'ok' | 'info') => void; toasts: Toast[]
  collectedExtra: number
  recordPayment: (id: string, amount: number, method: string, ref: string, date?: string) => void
  logFollowUp: (id: string, type: 'Email' | 'Call' | 'Text' | 'Meeting', summary: string, outcome?: string, nextDate?: string) => void
  updateStatus: (id: string, s: Status, reason?: string) => void
  setPromise: (id: string, date: string, amount: number, note: string) => void
  setPromiseStatus: (id: string, s: 'Kept' | 'Broken' | 'Pending') => void
  setFollowup: (fid: string, patch: Partial<Followup>) => void
  updateRetainage: (id: string, s: RetState) => void
  addInvoices: (list: Invoice[], source: 'csv' | 'manual') => void
  markNotificationsRead: () => void; readNotification: (id: string) => void
  setOwner: (id: string, owner: string) => void
}
const AppCtx = createContext<Ctx>(null as any)
export const useApp = () => useContext(AppCtx)

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>({ page: 'overview', params: {}, nonce: 0 })
  const [invoices, setInvoices] = useState(seedInvoices)
  const [followups, setFollowups] = useState(seedFollowups)
  const [activity, setActivity] = useState(seedActivity)
  const [notifications, setNotifications] = useState(seedNotifications)
  const [notes, setNotes] = useState(seedNotes)
  const [range, setRange] = useState(RANGES[0])
  const [openInvoice, setOpenInvoice] = useState<string | null>(null)
  const [draft, setDraft] = useState<DraftTarget>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [help, setHelp] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [collectedExtra, setCollectedExtra] = useState(0)

  const nav = useCallback((page: Page, id?: string, params: Record<string, any> = {}) => {
    setRoute((r) => ({ page, id, params, nonce: r.nonce + 1 }))
    setOpenInvoice(null)
    window.scrollTo({ top: 0 })
  }, [])
  const toast = useCallback((text: string, tone: 'ok' | 'info' = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])
  const log = useCallback((a: Omit<Activity, 'id' | 'when'>) => {
    setActivity((x) => [{ ...a, id: 'a' + Date.now() + Math.random(), when: `${TODAY}T${new Date().toTimeString().slice(0, 5)}` }, ...x])
  }, [])
  const upd = (id: string, fn: (i: Invoice) => Invoice) => setInvoices((l) => l.map((i) => (i.id === id ? fn(i) : i)))
  const cname = (id: string) => customers.find((c) => c.id === invoices.find((i) => i.id === id)?.customerId)?.name ?? ''
  const uid = () => Math.random().toString(36).slice(2, 9)

  const value: Ctx = {
    route, nav, invoices, followups, activity, notifications, notes, customers, projects, range, setRange, openInvoice, setOpenInvoice, draft, setDraft,
    importOpen, setImportOpen, addOpen, setAddOpen, help, setHelp, toast, toasts, collectedExtra,
    addNote: (key, text) => setNotes((n) => ({ ...n, [key]: [{ id: uid(), by: 'Alex Morgan', date: TODAY, text }, ...(n[key] ?? [])] })),
    recordPayment: (id, amount, method, ref, date = TODAY) => {
      const inv = invoices.find((i) => i.id === id)!
      upd(id, (i) => ({
        ...i, payments: [...i.payments, { id: 'pay-' + uid(), date, amount, method, ref: ref || 'Manual entry', by: 'Alex Morgan' }],
        promise: i.promise && i.promise.status === 'Pending' && amount >= i.promise.amount ? { ...i.promise, status: 'Kept' } : i.promise,
      }))
      setCollectedExtra((c) => c + amount)
      log({ kind: 'payment', text: `Payment received: ${usd(amount)} from ${cname(inv.id)}`, sub: `${id} · ${method}${ref ? ' ' + ref : ''}`, link: { page: 'invoices', id } })
      toast(`Recorded ${usd(amount)} against ${id}`)
    },
    logFollowUp: (id, type, summary, outcome, nextDate) => {
      upd(id, (i) => ({ ...i, contacts: [...i.contacts, { id: 'ct-' + uid(), date: TODAY, type, summary, by: 'Alex Morgan', outcome }] }))
      setFollowups((f) => {
        const done = f.map((x) => (x.invoiceId === id && x.status === 'open' && x.due <= TODAY ? { ...x, status: 'done' as const, doneOn: TODAY } : x))
        return nextDate ? [...done, { id: 'f' + uid(), invoiceId: id, due: nextDate, status: 'open', channel: type === 'Meeting' ? 'Call' : type, action: 'Scheduled follow-up after ' + type.toLowerCase() + ' contact' }] : done
      })
      log({ kind: 'followup', text: `Follow-up recorded with ${cname(id)}`, sub: `${id} · ${type} by Alex Morgan`, link: { page: 'invoices', id } })
      toast('Follow-up logged' + (nextDate ? ' and next one scheduled' : ''))
    },
    updateStatus: (id, s, reason) => {
      const inv = invoices.find((i) => i.id === id)!
      if (s === 'Disputed') {
        upd(id, (i) => ({ ...i, dispute: { reason: reason || 'Customer has raised a query on this invoice.', openedOn: TODAY, status: 'Open', owner: i.owner, amountDisputed: outstandingOf(i) } }))
        log({ kind: 'dispute', text: 'Dispute status changed to Open', sub: `${id} · ${cname(id)}`, link: { page: 'invoices', id } })
      } else if (s === 'Paid') {
        const o = outstandingOf(inv)
        if (o > 0) { value.recordPayment(id, o, 'Manual', 'Marked as paid'); upd(id, (i) => ({ ...i, dispute: i.dispute ? { ...i.dispute, status: 'Resolved' } : i.dispute })) }
        return
      } else if (inv.dispute) {
        upd(id, (i) => ({ ...i, dispute: { ...i.dispute!, status: 'Resolved' } }))
        log({ kind: 'dispute', text: 'Dispute status changed to Resolved', sub: `${id} · ${cname(id)}`, link: { page: 'invoices', id } })
      }
      toast(`${id} updated`)
    },
    setPromise: (id, date, amount, note) => {
      upd(id, (i) => ({ ...i, promise: { date, amount, note, status: 'Pending' } }))
      log({ kind: 'promise', text: `Payment promise updated for ${cname(id)}`, sub: `${id} · ${usd(amount)} by ${date}`, link: { page: 'invoices', id } })
      toast('Payment promise saved')
    },
    setPromiseStatus: (id, s) => { upd(id, (i) => (i.promise ? { ...i, promise: { ...i.promise, status: s } } : i)); toast(`Promise marked ${s.toLowerCase()}`) },
    setFollowup: (fid, patch) => setFollowups((f) => f.map((x) => (x.id === fid ? { ...x, ...patch } : x))),
    updateRetainage: (id, s) => {
      const inv = invoices.find((i) => i.id === id)!
      if (s === 'Released' && inv.retState !== 'Released') {
        upd(id, (i) => ({ ...i, retState: 'Released', retReleasedOn: TODAY, payments: [...i.payments, { id: 'pay-' + uid(), date: TODAY, amount: i.retainage, method: 'ACH', ref: 'Retainage release', by: 'Alex Morgan' }] }))
        setCollectedExtra((c) => c + inv.retainage)
        log({ kind: 'payment', text: `Retainage released: ${usd(inv.retainage)} from ${cname(id)}`, sub: `${id} · Marked released`, link: { page: 'retainage' } })
      } else upd(id, (i) => ({ ...i, retState: s }))
      toast(`Retainage status updated`)
    },
    addInvoices: (list, source) => {
      setInvoices((l) => [...l, ...list])
      log({ kind: 'import', text: source === 'csv' ? `${list.length} invoices imported from CSV` : `Invoice ${list[0].id} added`, sub: 'By Alex Morgan', link: { page: 'invoices' } })
      toast(source === 'csv' ? `${list.length} invoices imported (demo data)` : `Invoice ${list[0].id} created`)
    },
    markNotificationsRead: () => setNotifications((n) => n.map((x) => ({ ...x, read: true }))),
    readNotification: (id) => setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x))),
    setOwner: (id, owner) => { upd(id, (i) => ({ ...i, owner })); toast(`Responsible person set to ${owner}`) },
  }
  const v = useMemo(() => value, [route, invoices, followups, activity, notifications, notes, range, openInvoice, draft, importOpen, addOpen, help, toasts, collectedExtra]) // eslint-disable-line
  return <AppCtx.Provider value={v}>{children}</AppCtx.Provider>
}
