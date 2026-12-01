import type { Invoice } from '../data'
import { isValidISO } from './dates'
import { TODAY, daysBetween, fmtDate, shortDate, usd } from './format'

export type Status = 'Current' | 'Due soon' | 'Overdue' | 'Partially paid' | 'Disputed' | 'Paid'
export const STATUSES: Status[] = ['Current', 'Due soon', 'Overdue', 'Partially paid', 'Disputed', 'Paid']
export const round2 = (n: number) => Math.round(n * 100) / 100
/** Payments received (optionally only those on or before `asOf`). */
export const paidOf = (i: Invoice, asOf?: string) => round2(i.payments.filter((p) => !asOf || p.date <= asOf).reduce((s, p) => s + p.amount, 0))
/** Retainage still held by the customer. Released retainage is never counted as held. */
export const heldRet = (i: Invoice, asOf?: string) => {
  if (asOf && i.date > asOf) return 0
  if (i.retState === 'Released' && (!asOf || (i.retReleasedOn ?? '') <= asOf)) return 0
  return i.retainage
}
/** Collectible balance = amount − payments − retainage held. Never negative. */
export const outstandingOf = (i: Invoice, asOf?: string) => (asOf && i.date > asOf ? 0 : Math.max(0, round2(i.amount - paidOf(i, asOf) - heldRet(i, asOf))))
export const dpd = (i: Invoice, asOf: string = TODAY) => (outstandingOf(i, asOf) > 0 ? Math.max(0, daysBetween(i.due, asOf)) : 0)
export const isDisputed = (i: Invoice) => !!i.dispute && i.dispute.status !== 'Resolved'
/** Display status. NOTE: status is a label only; use dpd()/pastDue helpers for money that is past due. */
export const statusOf = (i: Invoice): Status => {
  const out = outstandingOf(i)
  if (isDisputed(i) && out > 0) return 'Disputed'
  if (out <= 0) return 'Paid'
  if (paidOf(i) > 0) return 'Partially paid'
  if (dpd(i) > 0) return 'Overdue'
  return daysBetween(TODAY, i.due) <= 7 ? 'Due soon' : 'Current'
}
export const BUCKETS = ['Current', '1–30', '31–60', '61–90', '90+'] as const
export const bucketOf = (i: Invoice, asOf: string = TODAY) => {
  const d = dpd(i, asOf)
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

/** Returns an error message, or '' when the payment is valid. */
export const validatePayment = (i: Invoice, amount: number, date: string, method: string, ref: string) => {
  const out = outstandingOf(i)
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter an amount greater than zero.'
  if (out <= 0) return 'This invoice has no collectible balance left.'
  if (round2(amount) > out) return `Amount exceeds the collectible balance of ${usd(out, { cents: true })}.`
  if (!isValidISO(date)) return 'Enter a valid payment date.'
  if (date < i.date) return `Payment date cannot be before the invoice date (${fmtDate(i.date)}).`
  if (date > TODAY) return 'Payment date cannot be in the future.'
  if (i.payments.some((p) => p.date === date && p.amount === round2(amount) && p.method === method)) return 'A payment with the same date, amount and method is already recorded.'
  if (ref.trim() && i.payments.some((p) => p.ref.toLowerCase() === ref.trim().toLowerCase())) return `Reference “${ref.trim()}” is already recorded on this invoice.`
  return ''
}
