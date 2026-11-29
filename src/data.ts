export type Payment = { id: string; date: string; amount: number; method: string; ref: string; by?: string }
export type Contact = { id: string; date: string; type: 'Email' | 'Call' | 'Text' | 'Meeting'; summary: string; by: string; outcome?: string }
export type Promise_ = { date: string; amount: number; note: string; status: 'Pending' | 'Kept' | 'Broken' }
export type Dispute = { reason: string; openedOn: string; status: 'Open' | 'Under review' | 'Resolved'; owner: string; amountDisputed: number }
export type RetState = 'Held' | 'Requested' | 'Released' | 'Disputed'
export type Invoice = {
  id: string; customerId: string; projectId: string; date: string; due: string; terms: string
  amount: number; retainage: number; retRelease: string; retState: RetState; retReleasedOn?: string
  owner: string; payments: Payment[]; contacts: Contact[]; promise?: Promise_; dispute?: Dispute
}
export type Customer = { id: string; name: string; contact: string; email: string; phone: string; city: string; avgDelay: number; avgDaysToPay: number; pctLate: number; reliability: 'Excellent' | 'Good' | 'Watch' | 'At risk'; since: string }
export type Project = { id: string; name: string; number: string; customerId: string; value: number; status: 'Active' | 'Completed'; location: string; start: string; end: string; pm: string; milestones: { name: string; amount: number; due: string; done: boolean }[] }
export type Followup = { id: string; invoiceId: string; due: string; status: 'open' | 'done'; channel: 'Email' | 'Call' | 'Text'; action: string; doneOn?: string }
export type Note = { id: string; by: string; date: string; text: string }
export type Activity = { id: string; kind: 'payment' | 'import' | 'followup' | 'promise' | 'dispute'; text: string; sub: string; when: string; link?: { page: string; id?: string } }
export type Notification = { id: string; title: string; body: string; when: string; read: boolean; link: { page: string; id?: string; params?: Record<string, unknown> } }

export const TEAM = ['Alex Morgan', 'Jordan Lee', 'Sam Okafor']

export const customers: Customer[] = [
  { id: 'c1', name: 'Apex Commercial Builders', contact: 'Daniel Reyes', email: 'daniel.reyes@apexcb.com', phone: '(312) 555-0148', city: 'Chicago, IL', avgDelay: 9, avgDaysToPay: 41, pctLate: 28, reliability: 'Good', since: '2022-03-14' },
  { id: 'c2', name: 'Northstar General Contractors', contact: 'Priya Natarajan', email: 'p.natarajan@northstargc.com', phone: '(612) 555-0192', city: 'Minneapolis, MN', avgDelay: 24, avgDaysToPay: 56, pctLate: 52, reliability: 'Watch', since: '2023-01-09' },
  { id: 'c3', name: 'Summit Property Development', contact: 'Marcus Whitfield', email: 'mwhitfield@summitpd.com', phone: '(303) 555-0117', city: 'Denver, CO', avgDelay: 14, avgDaysToPay: 47, pctLate: 38, reliability: 'Good', since: '2021-09-27' },
  { id: 'c4', name: 'Westbridge Construction', contact: 'Elena Kowalski', email: 'elena.k@westbridgeconstruction.com', phone: '(214) 555-0163', city: 'Dallas, TX', avgDelay: 31, avgDaysToPay: 63, pctLate: 61, reliability: 'At risk', since: '2023-06-02' },
  { id: 'c5', name: 'Sterling Facilities Group', contact: 'Tom Brennan', email: 'tbrennan@sterlingfg.com', phone: '(404) 555-0186', city: 'Atlanta, GA', avgDelay: 17, avgDaysToPay: 49, pctLate: 44, reliability: 'Watch', since: '2022-11-21' },
]

export const projects: Project[] = [
  { id: 'p1', name: 'Riverside Medical Center', number: 'RMC-2401', customerId: 'c1', value: 850000, status: 'Active', location: 'Chicago, IL', start: '2024-11-04', end: '2026-02-27', pm: 'Sam Okafor', milestones: [
    { name: 'Rough-in mechanical — Level 3', amount: 95000, due: '2025-07-03', done: false },
    { name: 'Air handling units set & piped', amount: 110000, due: '2025-08-15', done: false },
    { name: 'Controls & commissioning', amount: 140000, due: '2025-11-14', done: false } ] },
  { id: 'p2', name: 'Northpoint Office Tower', number: 'NOT-2402', customerId: 'c2', value: 1200000, status: 'Active', location: 'Minneapolis, MN', start: '2025-01-13', end: '2026-05-29', pm: 'Sam Okafor', milestones: [
    { name: 'Electrical risers floors 8–14', amount: 120000, due: '2025-07-10', done: false },
    { name: 'Fire alarm integration', amount: 78000, due: '2025-09-05', done: false } ] },
  { id: 'p3', name: 'Westlake Distribution Facility', number: 'WDF-2403', customerId: 'c3', value: 640000, status: 'Active', location: 'Denver, CO', start: '2025-02-03', end: '2025-12-12', pm: 'Jordan Lee', milestones: [
    { name: 'Rooftop unit commissioning', amount: 60000, due: '2025-07-18', done: false },
    { name: 'Dock-area plumbing completion', amount: 52000, due: '2025-09-26', done: false } ] },
  { id: 'p4', name: 'Central Plaza Renovation', number: 'CPR-2404', customerId: 'c4', value: 410000, status: 'Completed', location: 'Dallas, TX', start: '2024-08-19', end: '2025-04-25', pm: 'Jordan Lee', milestones: [
    { name: 'Final closeout & punch list', amount: 22000, due: '2025-06-30', done: false },
    { name: 'Retainage release', amount: 14000, due: '2025-07-28', done: false } ] },
  { id: 'p5', name: 'Greenfield Industrial Complex', number: 'GIC-2405', customerId: 'c5', value: 980000, status: 'Active', location: 'Atlanta, GA', start: '2024-12-02', end: '2026-01-30', pm: 'Sam Okafor', milestones: [
    { name: 'Process piping — Building B', amount: 88000, due: '2025-07-22', done: false },
    { name: 'Electrical switchgear energisation', amount: 125000, due: '2025-10-03', done: false } ] },
]

let pid = 0, cid = 0
const P = (date: string, amount: number, method = 'ACH', ref = ''): Payment => ({ id: `pay-${++pid}`, date, amount, method, ref })
const C = (date: string, type: Contact['type'], summary: string, by = 'Jordan Lee', outcome?: string): Contact => ({ id: `ct-${++cid}`, date, type, summary, by, outcome })

type Opt = Partial<Pick<Invoice, 'retState' | 'retReleasedOn' | 'promise' | 'dispute' | 'owner'>> & { pays?: Payment[]; contacts?: Contact[] }
const inv = (n: string, customerId: string, projectId: string, date: string, due: string, terms: string, amount: number, retainage: number, retRelease: string, o: Opt = {}): Invoice => ({
  id: `IMS-2025-${n}`, customerId, projectId, date, due, terms, amount, retainage, retRelease, retState: o.retState ?? 'Held', retReleasedOn: o.retReleasedOn,
  owner: o.owner ?? 'Jordan Lee', payments: o.pays ?? [], contacts: o.contacts ?? [], promise: o.promise, dispute: o.dispute,
})

export const seedInvoices: Invoice[] = [
  inv('0431', 'c1', 'p1', '2025-05-21', '2025-06-20', 'Net 30', 80000, 8000, '2025-09-30', { contacts: [C('2025-06-04', 'Email', 'Sent pay application confirmation; Daniel acknowledged receipt.', 'Jordan Lee', 'Acknowledged')] }),
  inv('0436', 'c2', 'p2', '2025-06-05', '2025-07-05', 'Net 30', 100000, 10000, '2025-10-15', { owner: 'Alex Morgan' }),
  inv('0428', 'c3', 'p3', '2025-05-17', '2025-07-01', 'Net 45', 60000, 3000, '2025-08-31', { pays: [P('2025-06-09', 15000, 'ACH', 'ACH-88214')], contacts: [C('2025-06-09', 'Email', 'Confirmed receipt of first partial payment and remaining balance schedule.', 'Jordan Lee', 'Partial paid')] }),
  inv('0440', 'c5', 'p5', '2025-06-11', '2025-06-18', 'Net 7', 10500, 0, '2025-06-18', { owner: 'Sam Okafor' }),
  inv('0419', 'c4', 'p4', '2025-05-06', '2025-06-05', 'Net 30', 45000, 4500, '2025-07-28', { promise: { date: '2025-06-20', amount: 40500, note: 'Elena confirmed payment is in the Friday check run.', status: 'Pending' }, contacts: [C('2025-06-12', 'Call', 'Spoke with Elena Kowalski; payment scheduled for the June 20 check run.', 'Jordan Lee', 'Promise to pay')] }),
  inv('0411', 'c5', 'p5', '2025-04-30', '2025-05-30', 'Net 30', 38000, 1900, '2025-08-15', { promise: { date: '2025-06-16', amount: 36100, note: 'Tom said a check would be mailed by Monday.', status: 'Pending' }, contacts: [C('2025-05-29', 'Email', 'Pre-due reminder sent to AP inbox.', 'Jordan Lee'), C('2025-06-01', 'Call', 'Tom Brennan promised check release by Monday.', 'Jordan Lee', 'Promise to pay')] }),
  inv('0415', 'c1', 'p1', '2025-05-11', '2025-06-10', 'Net 30', 20000, 0, '2025-06-10', { pays: [P('2025-06-12', 3550, 'Check', 'CHK-20417')], contacts: [C('2025-05-29', 'Email', 'Shared invoice copy and lien-free documentation requested by AP.', 'Jordan Lee')] }),
  inv('0417', 'c3', 'p3', '2025-05-09', '2025-06-08', 'Net 30', 3150, 0, '2025-06-08', { owner: 'Sam Okafor', contacts: [C('2025-05-26', 'Email', 'Sent change order backup for CO-03.', 'Sam Okafor')] }),
  inv('0384', 'c2', 'p2', '2025-04-02', '2025-05-02', 'Net 30', 60000, 6000, '2025-09-15', { owner: 'Alex Morgan', pays: [P('2025-05-28', 4500, 'ACH', 'ACH-87710')], promise: { date: '2025-06-16', amount: 20000, note: 'Priya committed to releasing $20,000 today.', status: 'Pending' }, contacts: [C('2025-05-20', 'Call', 'Priya said the owner has not released funds; will update by month end.', 'Alex Morgan', 'Delayed by owner'), C('2025-05-30', 'Email', 'Requested a firm payment date for remaining balance.', 'Alex Morgan')] }),
  inv('0392', 'c3', 'p3', '2025-03-26', '2025-04-25', 'Net 30', 30000, 1500, '2025-09-01', { pays: [P('2025-05-06', 10000, 'ACH', 'ACH-86402')], dispute: { reason: 'Customer questions percent complete billed for rooftop unit commissioning; supporting field reports requested.', openedOn: '2025-05-12', status: 'Under review', owner: 'Jordan Lee', amountDisputed: 18500 }, contacts: [C('2025-05-12', 'Email', 'Marcus raised a question on percent complete; sent field reports.', 'Jordan Lee', 'Dispute raised'), C('2025-06-10', 'Call', 'Walked Marcus through commissioning documentation; awaiting his review.', 'Jordan Lee', 'Under review')] }),
  inv('0397', 'c4', 'p4', '2025-04-10', '2025-05-10', 'Net 30', 6800, 0, '2025-05-10', { contacts: [C('2025-05-14', 'Email', 'Sent invoice reminder to AP contact.', 'Jordan Lee')] }),
  inv('0359', 'c1', 'p1', '2025-03-06', '2025-04-05', 'Net 30', 52000, 5200, '2025-07-10', { pays: [P('2025-05-02', 12000, 'ACH', 'ACH-85877')], promise: { date: '2025-06-27', amount: 15000, note: 'Daniel expects the next draw funding on June 27.', status: 'Pending' }, contacts: [C('2025-04-22', 'Email', 'Overdue reminder; asked for expected payment date.', 'Jordan Lee'), C('2025-06-13', 'Call', 'Daniel confirmed partial payment of $15,000 expected June 27.', 'Jordan Lee', 'Promise to pay')] }),
  inv('0348', 'c5', 'p5', '2025-02-26', '2025-03-28', 'Net 30', 28000, 1400, '2025-08-30', { promise: { date: '2025-06-16', amount: 26600, note: 'Tom indicated the payment batch posts today.', status: 'Pending' }, contacts: [C('2025-04-18', 'Email', 'Overdue reminder sent.', 'Jordan Lee'), C('2025-05-08', 'Call', 'Voicemail left with Tom Brennan.', 'Jordan Lee', 'No answer'), C('2025-05-27', 'Call', 'Tom promised payment in mid-June.', 'Jordan Lee', 'Promise to pay')] }),
  inv('0301', 'c2', 'p2', '2025-01-21', '2025-02-20', 'Net 30', 24000, 0, '2025-02-20', { owner: 'Alex Morgan', dispute: { reason: 'Customer states change order CO-07 (ductwork reroute) was not approved in writing; documentation requested.', openedOn: '2025-03-14', status: 'Open', owner: 'Alex Morgan', amountDisputed: 24000 }, contacts: [C('2025-03-14', 'Email', 'Priya disputed CO-07 approval; sent signed field directive.', 'Alex Morgan', 'Dispute raised'), C('2025-05-02', 'Call', 'Priya still reviewing CO-07 with the owner.', 'Alex Morgan', 'Under review')] }),
  inv('0314', 'c4', 'p4', '2025-01-30', '2025-03-01', 'Net 30', 15300, 0, '2025-03-01', { promise: { date: '2025-06-06', amount: 15300, note: 'Promised payment by June 6; not received.', status: 'Broken' }, contacts: [C('2025-04-09', 'Email', 'Overdue notice sent.', 'Jordan Lee'), C('2025-05-22', 'Call', 'Elena promised payment by June 6.', 'Jordan Lee', 'Promise to pay')] }),
  inv('0284', 'c1', 'p1', '2025-02-12', '2025-03-14', 'Net 30', 120000, 12000, '2025-07-02', { pays: [P('2025-04-04', 108000, 'ACH', 'ACH-83120')], contacts: [C('2025-06-02', 'Email', 'Asked Daniel to confirm retainage release timing.', 'Alex Morgan', 'Awaiting reply')] }),
  inv('0302', 'c5', 'p5', '2025-01-24', '2025-02-23', 'Net 30', 90000, 9000, '2025-05-30', { pays: [P('2025-03-27', 81000, 'ACH', 'ACH-82004')], contacts: [C('2025-06-03', 'Email', 'Retainage release was due May 30; requested status from Tom.', 'Alex Morgan', 'Awaiting reply')] }),
  inv('0330', 'c4', 'p4', '2025-02-10', '2025-03-12', 'Net 30', 95000, 9500, '2025-06-30', { pays: [P('2025-04-14', 85500, 'ACH', 'ACH-83388')] }),
  inv('0318', 'c2', 'p2', '2025-02-01', '2025-03-03', 'Net 30', 80000, 8000, '2025-06-09', { retState: 'Released', retReleasedOn: '2025-06-09', pays: [P('2025-03-02', 72000, 'ACH', 'ACH-82210'), P('2025-06-09', 8000, 'ACH', 'ACH-88190')], owner: 'Alex Morgan' }),
  inv('0108', 'c1', 'p1', '2025-01-10', '2025-02-09', 'Net 30', 65000, 0, '2025-02-09', { pays: [P('2025-02-24', 65000, 'ACH', 'ACH-81002')] }),
  inv('0112', 'c4', 'p4', '2025-01-20', '2025-02-19', 'Net 30', 38000, 0, '2025-02-19', { pays: [P('2025-03-31', 38000, 'Check', 'CHK-19902')] }),
  inv('0121', 'c2', 'p2', '2025-02-03', '2025-03-05', 'Net 30', 85000, 0, '2025-03-05', { pays: [P('2025-04-02', 85000, 'ACH', 'ACH-82760')] }),
  inv('0126', 'c3', 'p3', '2025-02-14', '2025-03-16', 'Net 30', 48000, 0, '2025-03-16', { pays: [P('2025-03-28', 48000, 'ACH', 'ACH-82601')] }),
  inv('0201', 'c5', 'p5', '2025-03-03', '2025-04-02', 'Net 30', 72000, 0, '2025-04-02', { pays: [P('2025-04-18', 72000, 'ACH', 'ACH-83670')] }),
  inv('0240', 'c1', 'p1', '2025-04-01', '2025-05-01', 'Net 30', 54000, 0, '2025-05-01', { pays: [P('2025-05-12', 54000, 'ACH', 'ACH-85302')] }),
  inv('0252', 'c3', 'p3', '2025-04-10', '2025-05-10', 'Net 30', 41500, 0, '2025-05-10', { pays: [P('2025-05-22', 41500, 'ACH', 'ACH-85913')] }),
  inv('0268', 'c2', 'p2', '2025-04-15', '2025-05-15', 'Net 30', 62000, 0, '2025-05-15', { pays: [P('2025-06-06', 62000, 'ACH', 'ACH-87905')], owner: 'Alex Morgan' }),
]

export const seedFollowups: Followup[] = [
  { id: 'f1', invoiceId: 'IMS-2025-0411', due: '2025-06-16', status: 'open', channel: 'Call', action: 'Confirm check mailed per promise to pay today' },
  { id: 'f2', invoiceId: 'IMS-2025-0384', due: '2025-06-16', status: 'open', channel: 'Email', action: 'Confirm $20,000 payment promised for today' },
  { id: 'f3', invoiceId: 'IMS-2025-0348', due: '2025-06-16', status: 'open', channel: 'Email', action: 'Confirm payment batch posted today' },
  { id: 'f4', invoiceId: 'IMS-2025-0440', due: '2025-06-17', status: 'open', channel: 'Email', action: 'Send friendly reminder ahead of June 18 due date' },
  { id: 'f5', invoiceId: 'IMS-2025-0431', due: '2025-06-18', status: 'open', channel: 'Email', action: 'Friendly reminder before June 20 due date' },
  { id: 'f6', invoiceId: 'IMS-2025-0419', due: '2025-06-20', status: 'open', channel: 'Call', action: 'Confirm payment promise for the June 20 check run' },
  { id: 'f7', invoiceId: 'IMS-2025-0359', due: '2025-06-27', status: 'open', channel: 'Email', action: 'Confirm $15,000 partial payment expected June 27' },
  { id: 'f8', invoiceId: 'IMS-2025-0436', due: '2025-06-30', status: 'open', channel: 'Email', action: 'Payment status enquiry before July 5 due date' },
  { id: 'f9', invoiceId: 'IMS-2025-0417', due: '2025-06-12', status: 'open', channel: 'Email', action: 'Send overdue reminder with CO-03 backup attached' },
  { id: 'f10', invoiceId: 'IMS-2025-0397', due: '2025-06-09', status: 'open', channel: 'Email', action: 'Overdue reminder; ask for expected payment date' },
  { id: 'f11', invoiceId: 'IMS-2025-0301', due: '2025-06-05', status: 'open', channel: 'Call', action: 'Clarify CO-07 dispute and agree next steps' },
  { id: 'f12', invoiceId: 'IMS-2025-0314', due: '2025-06-10', status: 'open', channel: 'Call', action: 'Missed promise to pay; request a new committed date' },
  { id: 'f13', invoiceId: 'IMS-2025-0415', due: '2025-06-13', status: 'open', channel: 'Email', action: 'Acknowledge $3,550 payment and request remaining $16,450' },
  { id: 'f14', invoiceId: 'IMS-2025-0392', due: '2025-06-10', status: 'done', channel: 'Call', action: 'Review commissioning documentation with customer', doneOn: '2025-06-10' },
  { id: 'f15', invoiceId: 'IMS-2025-0419', due: '2025-06-12', status: 'done', channel: 'Call', action: 'Overdue follow-up call', doneOn: '2025-06-12' },
  { id: 'f16', invoiceId: 'IMS-2025-0359', due: '2025-06-13', status: 'done', channel: 'Call', action: 'Request payment date on past-due balance', doneOn: '2025-06-13' },
  { id: 'f17', invoiceId: 'IMS-2025-0302', due: '2025-06-03', status: 'done', channel: 'Email', action: 'Request retainage release status', doneOn: '2025-06-03' },
]

export const seedNotes: Record<string, Note[]> = {
  'inv:IMS-2025-0392': [{ id: 'n1', by: 'Jordan Lee', date: '2025-06-10', text: 'Marcus wants superintendent sign-off on percent complete. Sam to send daily reports 05/19–05/23.' }],
  'inv:IMS-2025-0301': [{ id: 'n2', by: 'Alex Morgan', date: '2025-05-02', text: 'Signed field directive dated 01/09 supports CO-07. Escalate to Northstar PM if no movement by end of June.' }],
  'inv:IMS-2025-0384': [{ id: 'n3', by: 'Alex Morgan', date: '2025-05-30', text: 'Northstar paying subs only after owner draw. Keep weekly cadence.' }],
  'cus:c4': [{ id: 'n4', by: 'Alex Morgan', date: '2025-06-06', text: 'Two broken promises this quarter. Consider requiring joint-check or shorter terms on next award.' }],
  'cus:c2': [{ id: 'n5', by: 'Jordan Lee', date: '2025-05-20', text: 'Priya is responsive; delays driven by owner funding cycle at Northpoint.' }],
  'prj:p4': [{ id: 'n6', by: 'Jordan Lee', date: '2025-06-03', text: 'Project closed out in April. Punch list signed; remaining items are collection only.' }],
  'prj:p1': [{ id: 'n7', by: 'Sam Okafor', date: '2025-06-05', text: 'Level 3 rough-in ahead of schedule; next pay app targeted for early July.' }],
}

export const seedActivity: Activity[] = [
  { id: 'a1', kind: 'payment', text: 'Payment received: $3,550 from Apex Commercial Builders', sub: 'IMS-2025-0415 · Check CHK-20417', when: '2025-06-12T15:40', link: { page: 'invoices', id: 'IMS-2025-0415' } },
  { id: 'a2', kind: 'followup', text: 'Follow-up recorded with Apex Commercial Builders', sub: 'IMS-2025-0359 · Call by Jordan Lee', when: '2025-06-13T10:15', link: { page: 'invoices', id: 'IMS-2025-0359' } },
  { id: 'a3', kind: 'promise', text: 'Payment promise updated for Westbridge Construction', sub: 'IMS-2025-0419 · $40,500 by Jun 20', when: '2025-06-12T14:05', link: { page: 'invoices', id: 'IMS-2025-0419' } },
  { id: 'a4', kind: 'dispute', text: 'Dispute status changed to Under review', sub: 'IMS-2025-0392 · Summit Property Development', when: '2025-06-10T16:30', link: { page: 'invoices', id: 'IMS-2025-0392' } },
  { id: 'a5', kind: 'payment', text: 'Retainage released: $8,000 from Northstar General Contractors', sub: 'IMS-2025-0318 · ACH-88190', when: '2025-06-09T09:20', link: { page: 'retainage' } },
  { id: 'a6', kind: 'payment', text: 'Payment received: $15,000 from Summit Property Development', sub: 'IMS-2025-0428 · ACH-88214', when: '2025-06-09T08:52', link: { page: 'invoices', id: 'IMS-2025-0428' } },
  { id: 'a7', kind: 'import', text: '3 invoices imported from CSV', sub: 'Q2 progress billings · Alex Morgan', when: '2025-06-11T11:08', link: { page: 'invoices' } },
]

export const seedNotifications: Notification[] = [
  { id: 'nt1', title: '3 payment promises due today', body: 'Sterling, Northstar and Sterling have committed to pay today.', when: '2025-06-16T07:00', read: false, link: { page: 'followups', params: { tab: 'today' } } },
  { id: 'nt2', title: 'Broken promise: IMS-2025-0314', body: 'Westbridge missed the June 6 payment promise ($15,300).', when: '2025-06-15T08:00', read: false, link: { page: 'invoices', id: 'IMS-2025-0314' } },
  { id: 'nt3', title: 'Retainage past expected release', body: 'Greenfield Industrial Complex retainage ($9,000) was due May 30.', when: '2025-06-14T08:00', read: false, link: { page: 'retainage', params: { status: 'Overdue' } } },
  { id: 'nt4', title: 'Dispute moved to Under review', body: 'IMS-2025-0392 · Summit Property Development.', when: '2025-06-10T16:30', read: true, link: { page: 'invoices', id: 'IMS-2025-0392' } },
]

export const monthlyCollected = [
  { label: 'Jan', value: 168400, billed: 192000 }, { label: 'Feb', value: 182900, billed: 205500 }, { label: 'Mar', value: 196300, billed: 231000 },
  { label: 'Apr', value: 171800, billed: 214500 }, { label: 'May', value: 203600, billed: 226000 }, { label: 'Jun', value: 214800, billed: 160000 },
]
export const COLLECTED_THIS_MONTH_BASE = 214800
