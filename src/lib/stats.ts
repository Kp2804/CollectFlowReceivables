import type { Invoice } from '../data'
import { dpd, heldRet, outstandingOf, paidOf } from './derive'

export function summarize(list: Invoice[]) {
  const open = list.filter((i) => outstandingOf(i) > 0)
  const overdueList = open.filter((i) => dpd(i) > 0)
  return {
    invoiced: list.reduce((s, i) => s + i.amount, 0),
    collected: list.reduce((s, i) => s + paidOf(i), 0),
    outstanding: open.reduce((s, i) => s + outstandingOf(i), 0),
    retainage: list.reduce((s, i) => s + heldRet(i), 0),
    overdueCount: overdueList.length,
    overdueAmt: overdueList.reduce((s, i) => s + outstandingOf(i), 0),
    openCount: open.length,
  }
}
