import type { Customer, Invoice } from '../data'
import { TODAY, todayISO, addDays, addMonths, daysBetween } from './dates'
import { bucketOf, dpd, heldRet, isDisputed, outstandingOf, paidOf, round2 } from './derive'
import { lastMonths, monthKey, monthLabel } from './dates'

/** Aggregate summary used by every page (overview, projects, customers, reports). */
export function summarize(list: Invoice[], asOf = todayISO()) {
  const open = list.filter((i) => outstandingOf(i, asOf) > 0)
  const pastDue = open.filter((i) => dpd(i, asOf) > 0)
  const disputed = open.filter(isDisputed)
  const partial = open.filter((i) => paidOf(i, asOf) > 0)
  const sum = (l: Invoice[], f: (i: Invoice) => number) => round2(l.reduce((s, i) => s + f(i), 0))
  return {
    invoiced: sum(list.filter((i) => !asOf || i.date <= asOf), (i) => i.amount),
    collected: sum(list, (i) => paidOf(i, asOf)),
    outstanding: sum(open, (i) => outstandingOf(i, asOf)),
    retainage: sum(list, (i) => heldRet(i, asOf)),
    pastDueAmt: sum(pastDue, (i) => outstandingOf(i, asOf)),
    overdueAmt: sum(pastDue, (i) => outstandingOf(i, asOf)), // alias: total past-due collectible balance
    overdueCount: pastDue.length,
    openCount: open.length,
    partialCount: partial.length,
    disputedCount: disputed.length,
    disputedAmt: sum(disputed, (i) => outstandingOf(i, asOf)),
  }
}

/** Outstanding balance by aging bucket: [current, 1–30, 31–60, 61–90, 90+]. Sums to summarize().outstanding. */
export function agingBuckets(list: Invoice[], asOf?: string) {
  const b = [0, 0, 0, 0, 0]
  list.forEach((i) => { const o = outstandingOf(i, asOf); if (o > 0) b[bucketOf(i, asOf)] += o })
  return b.map(round2)
}

/** Past-due collectible balance split into mutually exclusive groups that add up to the total past due. */
export function pastDueBreakdown(list: Invoice[], asOf = todayISO()) {
  const r = { unpaid: 0, partial: 0, disputed: 0, unpaidCount: 0, partialCount: 0, disputedCount: 0, total: 0, current: 0 }
  list.forEach((i) => {
    const o = outstandingOf(i, asOf)
    if (o <= 0) return
    if (dpd(i, asOf) === 0) { r.current += o; return }
    if (isDisputed(i) && i.dispute!.openedOn <= asOf) { r.disputed += o; r.disputedCount++ } else if (paidOf(i, asOf) > 0) { r.partial += o; r.partialCount++ } else { r.unpaid += o; r.unpaidCount++ }
  })
  r.total = round2(round2(r.unpaid) + round2(r.partial) + round2(r.disputed))
  return { ...r, unpaid: round2(r.unpaid), partial: round2(r.partial), disputed: round2(r.disputed), current: round2(r.current) }
}

export const collectedBetween = (list: Invoice[], from: string, to: string) =>
  round2(list.filter((i) => i.date <= to).reduce((s, i) => s + i.payments.filter((p) => p.date >= i.date && p.date >= from && p.date <= to).reduce((a, p) => a + p.amount, 0), 0))

/** Real monthly billed/collected totals from invoice and payment records. */
export function monthlySeries(list: Invoice[], n = 6, from?: string, to = todayISO()) {
  const first = from === '0001-01-01' ? [...list.map((i) => i.date), ...list.flatMap((i) => i.payments.map((p) => p.date))].filter((d) => d <= to).sort()[0] ?? to : from
  const keys = first ? [] as string[] : lastMonths(to, n)
  if (first) for (let k = monthKey(first); k <= monthKey(to); k = addMonths(k, 1)) keys.push(k)
  return keys.map((k) => ({
    key: k, label: monthLabel(k),
    collected: collectedBetween(list, first && first > k + '-01' ? first : k + '-01', to < addDays(addMonths(k, 1) + '-01', -1) ? to : addDays(addMonths(k, 1) + '-01', -1)),
    billed: round2(list.filter((i) => monthKey(i.date) === k && (!first || i.date >= first) && i.date <= to).reduce((s, i) => s + i.amount, 0)),
  }))
}

export type Reliability = 'Excellent' | 'Good' | 'Watch' | 'At risk' | 'No history'
/** Payment behaviour computed from fully-paid invoices (date of final payment vs invoice and due dates). */
export function behaviour(c: Customer, all: Invoice[]) {
  const mine = all.filter((i) => i.customerId === c.id)
  const paid = mine.filter((i) => outstandingOf(i) === 0 && i.payments.length)
  const last = (i: Invoice) => [...i.payments].filter((p) => !p.retainage).map((p) => p.date).sort().pop() ?? i.payments[0].date
  const days = paid.map((i) => Math.max(0, daysBetween(i.date, last(i))))
  const delays = paid.map((i) => Math.max(0, daysBetween(i.due, last(i))))
  const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null)
  const lateCount = delays.filter((d) => d > 0).length
  const pctLate = paid.length ? Math.round((lateCount / paid.length) * 100) : null
  const avgDelay = avg(delays)
  const worstPastDue = Math.max(0, ...mine.map((i) => dpd(i)))
  let reliability: Reliability = 'No history'
  if (paid.length) {
    const lvl = pctLate! < 25 && avgDelay! <= 7 ? 3 : pctLate! < 50 && avgDelay! <= 15 ? 2 : pctLate! < 75 && avgDelay! <= 30 ? 1 : 0
    reliability = (['At risk', 'Watch', 'Good', 'Excellent'] as const)[Math.max(0, lvl - (worstPastDue > 60 ? 1 : 0))]
  }
  return { paidCount: paid.length, avgDaysToPay: avg(days), avgDelay, pctLate, reliability }
}

/** Share of logged contacts followed by a payment within 14 days. */
export function followupEffectiveness(list: Invoice[], from = '0001-01-01', to = todayISO()) {
  const by: Record<string, { contacts: number; paid: number }> = {}
  list.forEach((i) => i.contacts.filter((c) => c.date >= i.date && c.date >= from && c.date <= to).forEach((c) => {
    const e = (by[c.type] ??= { contacts: 0, paid: 0 })
    e.contacts++
    if (i.payments.some((p) => p.date >= c.date && p.date <= addDays(c.date, 14) && p.date <= to)) e.paid++
  }))
  return by
}
