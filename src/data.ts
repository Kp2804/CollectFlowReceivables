export type Payment = { id: string; date: string; amount: number; method: string; ref: string; by?: string; retainage?: boolean }
export type Contact = { id: string; date: string; type: 'Email' | 'Call' | 'Text' | 'Meeting'; summary: string; by: string; outcome?: string }
export type Promise_ = { date: string; amount: number; note: string; status: 'Pending' | 'Kept' | 'Broken' }
export type Dispute = { reason: string; openedOn: string; status: 'Open' | 'Under review' | 'Resolved'; owner: string; amountDisputed: number }
export type RetState = 'Held' | 'Requested' | 'Released' | 'Disputed'
export type Invoice = {
  id: string; customerId: string; projectId: string; date: string; due: string; terms: string
  amount: number; retainage: number; retRelease: string; retState: RetState; retReleasedOn?: string
  owner: string; payments: Payment[]; contacts: Contact[]; promise?: Promise_; dispute?: Dispute
}
export type Customer = { id: string; name: string; contact: string; email: string; phone: string; city: string; since: string }
export type Project = { id: string; name: string; number: string; customerId: string; value: number; status: 'Active' | 'Completed'; location: string; start: string; end: string; pm: string; milestones: { name: string; amount: number; due: string; done: boolean }[] }
export type Followup = { id: string; invoiceId: string; due: string; status: 'open' | 'done'; channel: 'Email' | 'Call' | 'Text'; action: string; doneOn?: string }
export type Note = { id: string; by: string; date: string; text: string }
export type Activity = { id: string; kind: 'payment' | 'import' | 'followup' | 'promise' | 'dispute'; text: string; sub: string; when: string; link?: { page: string; id?: string } }
export type Notification = { id: string; title: string; body: string; when: string; read: boolean; link: { page: string; id?: string; params?: Record<string, unknown> } }

import { TODAY, addDays, longMD, shortDate, usd } from './lib/format'
import { startOfMonth } from './lib/dates'
const MONTH_START = startOfMonth(TODAY)
/** Demo dates are offsets from today so the fictional timeline always sits around the current date. */
const D = (n: number) => addDays(TODAY, n)
/** Recent events never fall before the current month starts, so month-to-date figures are meaningful. */
const R = (n: number) => { const d = D(n); return n > -12 && d < MONTH_START ? MONTH_START : d }
const DT = (n: number, t: string) => `${R(n)}T${t}`
const MD = (n: number) => longMD(D(n))

export const TEAM = ['Alex Morgan', 'Jordan Lee', 'Sam Okafor']

export const customers: Customer[] = [
  { id: 'c1', name: 'Apex Commercial Builders', contact: 'Daniel Reyes', email: 'daniel.reyes@apexcb.com', phone: '(312) 555-0148', city: 'Chicago, IL', since: D(-1190) },
  { id: 'c2', name: 'Northstar General Contractors', contact: 'Priya Natarajan', email: 'p.natarajan@northstargc.com', phone: '(612) 555-0192', city: 'Minneapolis, MN', since: D(-889) },
  { id: 'c3', name: 'Summit Property Development', contact: 'Marcus Whitfield', email: 'mwhitfield@summitpd.com', phone: '(303) 555-0117', city: 'Denver, CO', since: D(-1358) },
  { id: 'c4', name: 'Westbridge Construction', contact: 'Elena Kowalski', email: 'elena.k@westbridgeconstruction.com', phone: '(214) 555-0163', city: 'Dallas, TX', since: D(-745) },
  { id: 'c5', name: 'Sterling Facilities Group', contact: 'Tom Brennan', email: 'tbrennan@sterlingfg.com', phone: '(404) 555-0186', city: 'Atlanta, GA', since: D(-938) },
]

export const projects: Project[] = [
  { id: 'p1', name: 'Riverside Medical Center', number: 'RMC-2401', customerId: 'c1', value: 850000, status: 'Active', location: 'Chicago, IL', start: D(-224), end: D(256), pm: 'Sam Okafor', milestones: [
    { name: 'Rough-in mechanical — Level 3', amount: 95000, due: D(17), done: false },
    { name: 'Air handling units set & piped', amount: 110000, due: D(60), done: false },
    { name: 'Controls & commissioning', amount: 140000, due: D(151), done: false } ] },
  { id: 'p2', name: 'Northpoint Office Tower', number: 'NOT-2402', customerId: 'c2', value: 1200000, status: 'Active', location: 'Minneapolis, MN', start: D(-230), end: D(347), pm: 'Sam Okafor', milestones: [
    { name: 'Electrical risers floors 8–14', amount: 120000, due: D(24), done: false },
    { name: 'Fire alarm integration', amount: 78000, due: D(81), done: false } ] },
  { id: 'p3', name: 'Westlake Distribution Facility', number: 'WDF-2403', customerId: 'c3', value: 640000, status: 'Active', location: 'Denver, CO', start: D(-230), end: D(179), pm: 'Jordan Lee', milestones: [
    { name: 'Rooftop unit commissioning', amount: 60000, due: D(32), done: false },
    { name: 'Dock-area plumbing completion', amount: 52000, due: D(102), done: false } ] },
  { id: 'p4', name: 'Central Plaza Renovation', number: 'CPR-2404', customerId: 'c4', value: 410000, status: 'Completed', location: 'Dallas, TX', start: D(-301), end: D(-35), pm: 'Jordan Lee', milestones: [
    { name: 'Final closeout & punch list', amount: 22000, due: D(14), done: false },
    { name: 'Retainage release', amount: 14000, due: D(42), done: false } ] },
  { id: 'p5', name: 'Greenfield Industrial Complex', number: 'GIC-2405', customerId: 'c5', value: 980000, status: 'Active', location: 'Atlanta, GA', start: D(-196), end: D(228), pm: 'Sam Okafor', milestones: [
    { name: 'Process piping — Building B', amount: 88000, due: D(36), done: false },
    { name: 'Electrical switchgear energisation', amount: 125000, due: D(109), done: false } ] },
]

let pid = 0, cid = 0
const P = (date: string, amount: number, method = 'ACH', ref = ''): Payment => ({ id: `pay-${++pid}`, date, amount, method, ref })
const C = (date: string, type: Contact['type'], summary: string, by = 'Jordan Lee', outcome?: string): Contact => ({ id: `ct-${++cid}`, date, type, summary, by, outcome })

type Opt = Partial<Pick<Invoice, 'retState' | 'retReleasedOn' | 'promise' | 'dispute' | 'owner'>> & { pays?: Payment[]; contacts?: Contact[] }
const inv = (n: string, customerId: string, projectId: string, date: string, due: string, terms: string, amount: number, retainage: number, retRelease: string, o: Opt = {}): Invoice => ({
  id: `IMS-2026-${n}`, customerId, projectId, date, due, terms, amount, retainage, retRelease, retState: o.retState ?? 'Held', retReleasedOn: o.retReleasedOn,
  owner: o.owner ?? 'Jordan Lee', payments: o.pays ?? [], contacts: o.contacts ?? [], promise: o.promise, dispute: o.dispute,
})

export const seedInvoices: Invoice[] = [
  inv('0431', 'c1', 'p1', D(-26), D(4), 'Net 30', 80000, 8000, D(106), { contacts: [C(R(-12), 'Email', 'Sent pay application confirmation; Daniel acknowledged receipt.', 'Jordan Lee', 'Acknowledged')] }),
  inv('0436', 'c2', 'p2', D(-11), D(19), 'Net 30', 100000, 10000, D(121), { owner: 'Alex Morgan' }),
  inv('0428', 'c3', 'p3', D(-30), D(15), 'Net 45', 60000, 3000, D(76), { pays: [P(R(-7), 15000, 'ACH', 'ACH-88214')], contacts: [C(R(-7), 'Email', 'Confirmed receipt of first partial payment and remaining balance schedule.', 'Jordan Lee', 'Partial paid')] }),
  inv('0440', 'c5', 'p5', D(-5), D(2), 'Net 7', 10500, 0, D(2), { owner: 'Sam Okafor' }),
  inv('0419', 'c4', 'p4', D(-41), D(-11), 'Net 30', 45000, 4500, D(42), { promise: { date: D(4), amount: 40500, note: `Elena confirmed payment is in the ${MD(4)} check run.`, status: 'Pending' }, contacts: [C(R(-4), 'Call', `Spoke with Elena Kowalski; payment scheduled for the ${MD(4)} check run.`, 'Jordan Lee', 'Promise to pay')] }),
  inv('0411', 'c5', 'p5', D(-47), D(-17), 'Net 30', 38000, 1900, D(60), { promise: { date: D(0), amount: 36100, note: 'Tom said a check would be mailed by the promised date.', status: 'Pending' }, contacts: [C(R(-18), 'Email', 'Pre-due reminder sent to AP inbox.', 'Jordan Lee'), C(R(-15), 'Call', 'Tom Brennan promised check release by the promised date.', 'Jordan Lee', 'Promise to pay')] }),
  inv('0415', 'c1', 'p1', D(-36), D(-6), 'Net 30', 20000, 0, D(-6), { pays: [P(R(-4), 3550, 'Check', 'CHK-20417')], contacts: [C(R(-18), 'Email', 'Shared invoice copy and lien-free documentation requested by AP.', 'Jordan Lee')] }),
  inv('0417', 'c3', 'p3', D(-38), D(-8), 'Net 30', 3150, 0, D(-8), { owner: 'Sam Okafor', contacts: [C(R(-21), 'Email', 'Sent change order backup for CO-03.', 'Sam Okafor')] }),
  inv('0384', 'c2', 'p2', D(-75), D(-45), 'Net 30', 60000, 6000, D(91), { owner: 'Alex Morgan', pays: [P(R(-19), 4500, 'ACH', 'ACH-87710')], promise: { date: D(0), amount: 20000, note: 'Priya committed to releasing $20,000 today.', status: 'Pending' }, contacts: [C(R(-27), 'Call', 'Priya said the owner has not released funds; will update by month end.', 'Alex Morgan', 'Delayed by owner'), C(R(-17), 'Email', 'Requested a firm payment date for remaining balance.', 'Alex Morgan')] }),
  inv('0392', 'c3', 'p3', D(-82), D(-52), 'Net 30', 30000, 1500, D(77), { pays: [P(R(-41), 10000, 'ACH', 'ACH-86402')], dispute: { reason: 'Customer questions percent complete billed for rooftop unit commissioning; supporting field reports requested.', openedOn: D(-35), status: 'Under review', owner: 'Jordan Lee', amountDisputed: 18500 }, contacts: [C(R(-35), 'Email', 'Marcus raised a question on percent complete; sent field reports.', 'Jordan Lee', 'Dispute raised'), C(R(-6), 'Call', 'Walked Marcus through commissioning documentation; awaiting his review.', 'Jordan Lee', 'Under review')] }),
  inv('0397', 'c4', 'p4', D(-67), D(-37), 'Net 30', 6800, 0, D(-37), { contacts: [C(R(-33), 'Email', 'Sent invoice reminder to AP contact.', 'Jordan Lee')] }),
  inv('0359', 'c1', 'p1', D(-102), D(-72), 'Net 30', 52000, 5200, D(24), { pays: [P(R(-45), 12000, 'ACH', 'ACH-85877')], promise: { date: D(11), amount: 15000, note: `Daniel expects the next draw funding on ${MD(11)}.`, status: 'Pending' }, contacts: [C(R(-55), 'Email', 'Overdue reminder; asked for expected payment date.', 'Jordan Lee'), C(R(-3), 'Call', `Daniel confirmed partial payment of $15,000 expected ${MD(11)}.`, 'Jordan Lee', 'Promise to pay')] }),
  inv('0348', 'c5', 'p5', D(-110), D(-80), 'Net 30', 28000, 1400, D(75), { promise: { date: D(0), amount: 26600, note: 'Tom indicated the payment batch posts today.', status: 'Pending' }, contacts: [C(R(-59), 'Email', 'Overdue reminder sent.', 'Jordan Lee'), C(R(-39), 'Call', 'Voicemail left with Tom Brennan.', 'Jordan Lee', 'No answer'), C(R(-20), 'Call', `Tom promised payment by ${MD(0)}.`, 'Jordan Lee', 'Promise to pay')] }),
  inv('0301', 'c2', 'p2', D(-146), D(-116), 'Net 30', 24000, 0, D(-116), { owner: 'Alex Morgan', dispute: { reason: 'Customer states change order CO-07 (ductwork reroute) was not approved in writing; documentation requested.', openedOn: D(-94), status: 'Open', owner: 'Alex Morgan', amountDisputed: 24000 }, contacts: [C(R(-94), 'Email', 'Priya disputed CO-07 approval; sent signed field directive.', 'Alex Morgan', 'Dispute raised'), C(R(-45), 'Call', 'Priya still reviewing CO-07 with the owner.', 'Alex Morgan', 'Under review')] }),
  inv('0314', 'c4', 'p4', D(-137), D(-107), 'Net 30', 15300, 0, D(-107), { promise: { date: D(-10), amount: 15300, note: `Promised payment by ${MD(-10)}; not received.`, status: 'Broken' }, contacts: [C(R(-68), 'Email', 'Overdue notice sent.', 'Jordan Lee'), C(R(-25), 'Call', `Elena promised payment by ${MD(-10)}.`, 'Jordan Lee', 'Promise to pay')] }),
  inv('0284', 'c1', 'p1', D(-124), D(-94), 'Net 30', 120000, 12000, D(16), { pays: [P(R(-73), 108000, 'ACH', 'ACH-83120')], contacts: [C(R(-14), 'Email', 'Asked Daniel to confirm retainage release timing.', 'Alex Morgan', 'Awaiting reply')] }),
  inv('0302', 'c5', 'p5', D(-143), D(-113), 'Net 30', 90000, 9000, D(-17), { pays: [P(R(-81), 81000, 'ACH', 'ACH-82004')], contacts: [C(R(-13), 'Email', `Retainage release was due ${MD(-17)}; requested status from Tom.`, 'Alex Morgan', 'Awaiting reply')] }),
  inv('0330', 'c4', 'p4', D(-126), D(-96), 'Net 30', 95000, 9500, D(14), { pays: [P(R(-63), 85500, 'ACH', 'ACH-83388')] }),
  inv('0318', 'c2', 'p2', D(-135), D(-105), 'Net 30', 80000, 8000, D(-7), { retState: 'Released', retReleasedOn: R(-7), pays: [P(R(-106), 72000, 'ACH', 'ACH-82210'), { ...P(R(-7), 8000, 'ACH', 'ACH-88190'), retainage: true }], owner: 'Alex Morgan' }),
  inv('0108', 'c1', 'p1', D(-157), D(-127), 'Net 30', 65000, 0, D(-127), { pays: [P(D(-130), 65000, 'ACH', 'ACH-81002')] }),
  inv('0112', 'c4', 'p4', D(-147), D(-117), 'Net 30', 38000, 0, D(-117), { pays: [P(R(-77), 38000, 'Check', 'CHK-19902')] }),
  inv('0121', 'c2', 'p2', D(-133), D(-103), 'Net 30', 85000, 0, D(-103), { pays: [P(R(-75), 85000, 'ACH', 'ACH-82760')] }),
  inv('0126', 'c3', 'p3', D(-122), D(-92), 'Net 30', 48000, 0, D(-92), { pays: [P(D(-95), 48000, 'ACH', 'ACH-82601')] }),
  inv('0201', 'c5', 'p5', D(-105), D(-75), 'Net 30', 72000, 0, D(-75), { pays: [P(R(-59), 72000, 'ACH', 'ACH-83670')] }),
  inv('0240', 'c1', 'p1', D(-76), D(-46), 'Net 30', 54000, 0, D(-46), { pays: [P(D(-48), 54000, 'ACH', 'ACH-85302')] }),
  inv('0252', 'c3', 'p3', D(-67), D(-37), 'Net 30', 41500, 0, D(-37), { pays: [P(D(-40), 41500, 'ACH', 'ACH-85913')] }),
  inv('0268', 'c2', 'p2', D(-62), D(-32), 'Net 30', 62000, 0, D(-32), { pays: [P(R(-10), 62000, 'ACH', 'ACH-87905')], owner: 'Alex Morgan' }),
  inv('0091', 'c3', 'p3', D(-190), D(-160), 'Net 30', 36000, 0, D(-160), { pays: [P(D(-142), 36000, 'ACH', 'ACH-70114')] }),
  inv('0094', 'c4', 'p4', D(-185), D(-155), 'Net 30', 44000, 0, D(-155), { pays: [P(D(-118), 44000, 'Check', 'CHK-18877')] }),
  inv('0097', 'c5', 'p5', D(-180), D(-150), 'Net 30', 52000, 0, D(-150), { pays: [P(D(-152), 52000, 'ACH', 'ACH-70655')] }),
  inv('0099', 'c1', 'p1', D(-175), D(-145), 'Net 30', 61000, 0, D(-145), { pays: [P(D(-146), 61000, 'ACH', 'ACH-70702')] }),
  inv('0103', 'c2', 'p2', D(-170), D(-140), 'Net 30', 48000, 0, D(-140), { owner: 'Alex Morgan', pays: [P(D(-104), 48000, 'ACH', 'ACH-71230')] }),
]

export const seedFollowups: Followup[] = [
  { id: 'f1', invoiceId: 'IMS-2026-0411', due: D(0), status: 'open', channel: 'Call', action: 'Confirm check mailed per promise to pay today' },
  { id: 'f2', invoiceId: 'IMS-2026-0384', due: D(0), status: 'open', channel: 'Email', action: 'Confirm $20,000 payment promised for today' },
  { id: 'f3', invoiceId: 'IMS-2026-0348', due: D(0), status: 'open', channel: 'Email', action: 'Confirm payment batch posted today' },
  { id: 'f4', invoiceId: 'IMS-2026-0440', due: D(1), status: 'open', channel: 'Email', action: `Send friendly reminder ahead of ${MD(2)} due date` },
  { id: 'f5', invoiceId: 'IMS-2026-0431', due: D(2), status: 'open', channel: 'Email', action: `Friendly reminder before ${MD(4)} due date` },
  { id: 'f6', invoiceId: 'IMS-2026-0419', due: D(4), status: 'open', channel: 'Call', action: `Confirm payment promise for the ${MD(4)} check run` },
  { id: 'f7', invoiceId: 'IMS-2026-0359', due: D(11), status: 'open', channel: 'Email', action: `Confirm $15,000 partial payment expected ${MD(11)}` },
  { id: 'f8', invoiceId: 'IMS-2026-0436', due: D(14), status: 'open', channel: 'Email', action: `Payment status enquiry before ${MD(19)} due date` },
  { id: 'f9', invoiceId: 'IMS-2026-0417', due: D(-4), status: 'open', channel: 'Email', action: 'Send overdue reminder with CO-03 backup attached' },
  { id: 'f10', invoiceId: 'IMS-2026-0397', due: D(-7), status: 'open', channel: 'Email', action: 'Overdue reminder; ask for expected payment date' },
  { id: 'f11', invoiceId: 'IMS-2026-0301', due: D(-11), status: 'open', channel: 'Call', action: 'Clarify CO-07 dispute and agree next steps' },
  { id: 'f12', invoiceId: 'IMS-2026-0314', due: D(-6), status: 'open', channel: 'Call', action: 'Missed promise to pay; request a new committed date' },
  { id: 'f13', invoiceId: 'IMS-2026-0415', due: D(-3), status: 'open', channel: 'Email', action: 'Acknowledge $3,550 payment and request remaining $16,450' },
  { id: 'f14', invoiceId: 'IMS-2026-0392', due: R(-6), status: 'done', channel: 'Call', action: 'Review commissioning documentation with customer', doneOn: R(-6) },
  { id: 'f15', invoiceId: 'IMS-2026-0419', due: R(-4), status: 'done', channel: 'Call', action: 'Overdue follow-up call', doneOn: R(-4) },
  { id: 'f16', invoiceId: 'IMS-2026-0359', due: R(-3), status: 'done', channel: 'Call', action: 'Request payment date on past-due balance', doneOn: R(-3) },
  { id: 'f17', invoiceId: 'IMS-2026-0302', due: R(-13), status: 'done', channel: 'Email', action: 'Request retainage release status', doneOn: R(-13) },
]

export const seedNotes: Record<string, Note[]> = {
  'inv:IMS-2026-0392': [{ id: 'n1', by: 'Jordan Lee', date: D(-6), text: 'Marcus wants superintendent sign-off on percent complete. Sam to send the daily field reports for the commissioning week.' }],
  'inv:IMS-2026-0301': [{ id: 'n2', by: 'Alex Morgan', date: D(-45), text: `Signed field directive from the original install supports CO-07. Escalate to Northstar PM if no movement by ${MD(7)}.` }],
  'inv:IMS-2026-0384': [{ id: 'n3', by: 'Alex Morgan', date: D(-17), text: 'Northstar paying subs only after owner draw. Keep weekly cadence.' }],
  'cus:c4': [{ id: 'n4', by: 'Alex Morgan', date: D(-10), text: 'Two broken promises this quarter. Consider requiring joint-check or shorter terms on next award.' }],
  'cus:c2': [{ id: 'n5', by: 'Jordan Lee', date: D(-27), text: 'Priya is responsive; delays driven by owner funding cycle at Northpoint.' }],
  'prj:p4': [{ id: 'n6', by: 'Jordan Lee', date: D(-13), text: `Project closed out ${MD(-35)}. Punch list signed; remaining items are collection only.` }],
  'prj:p1': [{ id: 'n7', by: 'Sam Okafor', date: D(-11), text: `Level 3 rough-in ahead of schedule; next pay app targeted for ${MD(17)}.` }],
}

export const seedActivity: Activity[] = [
  { id: 'a1', kind: 'payment', text: 'Payment received: $3,550 from Apex Commercial Builders', sub: 'IMS-2026-0415 · Check CHK-20417', when: DT(-4, '15:40'), link: { page: 'invoices', id: 'IMS-2026-0415' } },
  { id: 'a2', kind: 'followup', text: 'Follow-up recorded with Apex Commercial Builders', sub: 'IMS-2026-0359 · Call by Jordan Lee', when: DT(-3, '10:15'), link: { page: 'invoices', id: 'IMS-2026-0359' } },
  { id: 'a3', kind: 'promise', text: 'Payment promise updated for Westbridge Construction', sub: `IMS-2026-0419 · $40,500 by ${shortDate(D(4))}`, when: DT(-4, '14:05'), link: { page: 'invoices', id: 'IMS-2026-0419' } },
  { id: 'a4', kind: 'dispute', text: 'Dispute status changed to Under review', sub: 'IMS-2026-0392 · Summit Property Development', when: DT(-6, '16:30'), link: { page: 'invoices', id: 'IMS-2026-0392' } },
  { id: 'a5', kind: 'payment', text: 'Retainage released: $8,000 from Northstar General Contractors', sub: 'IMS-2026-0318 · ACH-88190', when: DT(-7, '09:20'), link: { page: 'retainage' } },
  { id: 'a6', kind: 'payment', text: 'Payment received: $15,000 from Summit Property Development', sub: 'IMS-2026-0428 · ACH-88214', when: DT(-7, '08:52'), link: { page: 'invoices', id: 'IMS-2026-0428' } },
  { id: 'a7', kind: 'import', text: '3 invoices imported from CSV', sub: 'Progress billings · Alex Morgan', when: DT(-5, '11:08'), link: { page: 'invoices' } },
]

