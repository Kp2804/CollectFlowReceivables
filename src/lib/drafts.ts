import type { Customer, Invoice, Project } from '../data'
import { fmtDate, usd } from './format'
import { dpd, heldRet, outstandingOf, paidOf } from './derive'

export type DraftType = 'friendly' | 'status' | 'overdue' | 'promise' | 'dispute'
export const DRAFT_TYPES: { value: DraftType; label: string; hint: string }[] = [
  { value: 'friendly', label: 'Friendly payment reminder', hint: 'Courteous nudge before or just after the due date' },
  { value: 'status', label: 'Payment status enquiry', hint: 'Ask where the invoice sits in their approval process' },
  { value: 'overdue', label: 'Overdue payment reminder', hint: 'Clear, professional note on a past-due balance' },
  { value: 'promise', label: 'Payment promise confirmation', hint: 'Confirm a date and amount the customer committed to' },
  { value: 'dispute', label: 'Dispute clarification', hint: 'Understand the concern and offer supporting documents' },
]
export const suggestType = (i: Invoice): DraftType => {
  if (i.dispute && i.dispute.status !== 'Resolved') return 'dispute'
  if (i.promise?.status === 'Pending') return 'promise'
  if (dpd(i) > 0) return 'overdue'
  return 'friendly'
}

export function generateDraft(type: DraftType, i: Invoice, c: Customer, p: Project, variant = 0, sender = 'Alex Morgan') {
  const first = c.contact.split(' ')[0]
  const out = usd(outstandingOf(i), { cents: true })
  const due = fmtDate(i.due)
  const days = dpd(i)
  const ref = `${i.id} (${p.name}, ${p.number})`
  const total = usd(i.amount, { cents: true })
  const held = heldRet(i) > 0 ? ` and ${usd(heldRet(i), { cents: true })} of retainage held separately` : ''
  const paidLine = paidOf(i) > 0 || heldRet(i) > 0 ? ` The invoice total is ${total}; ${usd(paidOf(i), { cents: true })} has been received${held}, leaving ${out} currently due.` : ` The invoice total is ${total}.`
  const v = variant % 3
  const open = [`I hope you're having a good week.`, `I hope all is well on the ${p.name} project.`, `I hope this note finds you well.`][v]
  const close = [`Thank you for your help, and please let me know if there is anything you need from our side.`, `Many thanks. I'm happy to resend any paperwork that would help.`, `I appreciate your time and the continued partnership.`][v]
  const sig = `\n\nBest regards,\n${sender}\nIronline Mechanical Services`
  let subject = '', body = ''
  switch (type) {
    case 'friendly':
      subject = `Friendly reminder: Invoice ${i.id} — ${p.name}`
      body = `Hi ${first},\n\n${open} This is a friendly reminder that invoice ${ref} for ${out} ${days > 0 ? `was due on ${due}` : `is due on ${due}`}${i.terms ? ` (${i.terms})` : ''}.${paidLine}\n\nIf the payment is already in process, please disregard this note. Otherwise, could you confirm the expected payment date?\n\n${close}${sig}`
      break
    case 'status':
      subject = `Payment status: Invoice ${i.id} — ${p.name}`
      body = `Hi ${first},\n\n${open} I'm checking in on the status of invoice ${ref}, with an outstanding balance of ${out} and a due date of ${due}.${paidLine}\n\nCould you let me know whether it has been approved for payment and, if so, the expected payment date? If anything is missing from our submission, tell me what you need and I'll send it right away.\n\n${close}${sig}`
      break
    case 'overdue':
      subject = `Past-due invoice ${i.id} — ${p.name}`
      body = `Hi ${first},\n\n${open} Our records show invoice ${ref} remains open with an outstanding balance of ${out}. The due date was ${due}${days > 0 ? `, which is ${days} day${days === 1 ? '' : 's'} ago` : ''}.${paidLine}\n\nCould you please confirm when we can expect payment, or let me know if there is anything holding it up? I'm glad to resend the invoice or supporting documents.\n\n${close}${sig}`
      break
    case 'promise': {
      const pr = i.promise
      subject = `Confirming payment plan: Invoice ${i.id}`
      body = pr
        ? `Hi ${first},\n\nThank you for speaking with us. To confirm my notes: you expect to pay ${usd(pr.amount, { cents: true })} toward invoice ${ref} by ${fmtDate(pr.date)}. The invoice's outstanding balance is ${out} and its due date was ${due}.\n\nPlease reply if any of those details differ from what you have. Once payment is issued, a remittance reference would help us apply it promptly.\n\n${close}${sig}`
        : `Hi ${first},\n\nThank you for your time. I'd like to confirm the payment date and amount for invoice ${ref}, which has an outstanding balance of ${out} (due ${due}). Could you share the date and amount you expect to pay so I can record it accurately?\n\n${close}${sig}`
      break
    }
    case 'dispute': {
      const dsp = i.dispute
      subject = `Invoice ${i.id}: your question and next steps`
      body = `Hi ${first},\n\n${open} Thank you for raising your question on invoice ${ref}, with ${out} outstanding and a due date of ${due}.${dsp ? ` My understanding is: ${dsp.reason}` : ''}\n\nTo help us resolve this quickly, could you tell us which line items or amounts you'd like to review? I can send supporting documents such as field reports, signed approvals or the schedule of values, and we can arrange a short call if useful.\n\n${close}${sig}`
      break
    }
  }
  return { subject, body, to: c.email }
}
