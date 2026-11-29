import type { Invoice } from '../data'
import { TODAY, daysBetween, fmtDate, shortDate, usd } from './format'

export type Status = 'Current' | 'Due soon' | 'Overdue' | 'Partially paid' | 'Disputed' | 'Paid'
export const STATUSES: Status[] = ['Current', 'Due soon', 'Overdue', 'Partially paid', 'Disputed', 'Paid']
export const paidOf = (i: Invoice) => i.payments.reduce((s, p) => s + p.amount, 0)
export const heldRet = (i: Invoice) => (i.retState === 'Released' ? 0 : i.retainage)
export const outstandingOf = (i: Invoice) => Math.max(0, i.amount - paidOf(i) - heldRet(i))
export const dpd = (i: Invoice) => (outstandingOf(i) > 0 ? Math.max(0, daysBetween(i.due, TODAY)) : 0)
export const isDisputed = (i: Invoice) => !!i.dispute && i.dispute.status !== 'Resolved'
export const statusOf = (i: Invoice): Status => {
  const out = outstandingOf(i)
  if (isDisputed(i) && out > 0) return 'Disputed'
  if (out <= 0) return 'Paid'
  if (daysBetween(i.due, TODAY) > 0 || paidOf(i) > 0) return paidOf(i) > 0 ? 'Partially paid' : 'Overdue'
  return daysBetween(TODAY, i.due) <= 7 ? 'Due soon' : 'Current'
}
export const BUCKETS = ['Current', '1–30', '31–60', '61–90', '90+'] as const
export const bucketOf = (i: Invoice) => {
  const d = dpd(i)
  return d === 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4
}
export const lastContact = (i: Invoice) => [...i.contacts].sort((a, b) => b.date.localeCompare(a.date))[0]
export const isStale = (i: Invoice) => {
  if (dpd(i) === 0) return false
  const lc = lastContact(i)
  return !lc || daysBetween(lc.date, TODAY) > 14
}
export const nextActionOf = (i: Invoice) => {
  const s = statusOf(i)
  const d = dpd(i)
  if (s === 'Paid') return i.retState !== 'Released' && i.retainage > 0 ? 'Track retainage release' : 'No action needed'
  if (s === 'Disputed') return 'Resolve dispute'
  if (i.promise?.status === 'Pending') return daysBetween(i.promise.date, TODAY) === 0 ? 'Confirm payment due today' : `Confirm promise · ${shortDate(i.promise.date)}`
  if (i.promise?.status === 'Broken') return 'Re-secure payment date'
  if (d > 60) return 'Escalate by phone'
  if (d > 0) return isStale(i) ? 'Send overdue reminder' : 'Await response'
  if (s === 'Due soon') return 'Send friendly reminder'
  if (s === 'Partially paid') return 'Monitor remaining balance'
  return 'Monitor'
}
export type RetStatus = 'Held' | 'Approaching release' | 'Overdue' | 'Release requested' | 'Disputed' | 'Released'
export const RET_STATUSES: RetStatus[] = ['Held', 'Approaching release', 'Overdue', 'Release requested', 'Disputed', 'Released']
export const retStatusOf = (i: Invoice): RetStatus => {
  if (i.retState === 'Released') return 'Released'
  if (i.retState === 'Disputed') return 'Disputed'
  if (i.retState === 'Requested') return 'Release requested'
  const d = daysBetween(TODAY, i.retRelease)
  return d < 0 ? 'Overdue' : d <= 45 ? 'Approaching release' : 'Held'
}
export const retActionOf = (i: Invoice) => {
  switch (retStatusOf(i)) {
    case 'Overdue': return 'Escalate release request'
    case 'Approaching release': return 'Prepare release request'
    case 'Release requested': return 'Await release payment'
    case 'Disputed': return 'Resolve retainage dispute'
    case 'Released': return 'Complete'
    default: return 'Monitor to release date'
  }
}
export const toneOf = (s: Status) => ({ Current: 'slate', 'Due soon': 'amber', Overdue: 'red', 'Partially paid': 'blue', Disputed: 'purple', Paid: 'green' }[s] as Tone)
export type Tone = 'slate' | 'amber' | 'red' | 'blue' | 'purple' | 'green'
export const fmtMoney = usd
export { fmtDate }
