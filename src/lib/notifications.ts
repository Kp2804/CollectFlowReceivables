import type { Followup, Invoice } from '../data'
import { TODAY } from './dates'
import { outstandingOf, retStatusOf } from './derive'
import { usd } from './format'
export type Notice = { id: string; title: string; body: string; link: { page: string; id?: string; params?: Record<string, unknown> } }

/** Notifications are derived from live records so they always match the data. */
export function buildNotices(invoices: Invoice[], followups: Followup[], name: (inv: Invoice) => string): Notice[] {
  const out: Notice[] = []
  const today = followups.filter((f) => f.status === 'open' && f.due === TODAY)
  if (today.length) out.push({ id: `fu-today:${TODAY}:${today.length}`, title: `${today.length} follow-up${today.length > 1 ? 's' : ''} due today`, body: 'Review promises and scheduled contacts.', link: { page: 'followups', params: { tab: 'today' } } })
  invoices.forEach((i) => {
    if (i.promise?.status === 'Broken' && outstandingOf(i) > 0) out.push({ id: `broken:${i.id}`, title: `Broken promise: ${i.id}`, body: `${name(i)} missed the payment promise (${usd(i.promise.amount)}).`, link: { page: 'invoices', id: i.id } })
    if (i.retainage > 0 && retStatusOf(i) === 'Overdue') out.push({ id: `ret:${i.id}`, title: 'Retainage past expected release', body: `${i.id} · ${usd(i.retainage)} · ${name(i)}`, link: { page: 'retainage', params: { status: 'Overdue' } } })
    if (i.dispute && i.dispute.status === 'Under review') out.push({ id: `disp:${i.id}`, title: 'Dispute under review', body: `${i.id} · ${name(i)}`, link: { page: 'invoices', id: i.id } })
  })
  return out
}
