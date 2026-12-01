import { useMemo, useState } from 'react'
import { Upload, FileSpreadsheet, AlertTriangle, XCircle, CheckCircle2 } from 'lucide-react'
import { useApp } from '../store'
import type { Invoice } from '../data'
import { Button, Field, Modal, Select, TableWrap, Td, Th, inputCls } from './ui'
import { TODAY, addDays, cx, daysBetween, usd } from '../lib/format'
import { isValidISO } from '../lib/dates'

const FIELDS = [
  { key: 'id', label: 'Invoice number', req: true, syn: ['invoice', 'inv', 'number', 'no'] },
  { key: 'customer', label: 'Customer', req: true, syn: ['customer', 'client', 'gc', 'contractor'] },
  { key: 'project', label: 'Project', req: true, syn: ['project', 'job'] },
  { key: 'date', label: 'Invoice date', req: true, syn: ['invoice date', 'date', 'issued'] },
  { key: 'due', label: 'Due date', req: true, syn: ['due'] },
  { key: 'amount', label: 'Invoice amount', req: true, syn: ['amount', 'total', 'gross'] },
  { key: 'retainage', label: 'Retainage', req: false, syn: ['retain', 'retention'] },
] as const
type FKey = (typeof FIELDS)[number]['key']

const d = (n: number) => addDays(TODAY, n)
const sampleCSV = () => `Inv #,Customer Name,Job,Date,Due,Gross Amount,Retainage Held
IMS-2026-0445,Apex Commercial Builders,Riverside Medical Center,${d(-3)},${d(27)},46500,4650
IMS-2026-0446,Northstar General Contractors,Northpoint Office Tower,${d(-3)},${d(27)},38200,3820
IMS-2026-0447,Summit Property Development,Westlake Distribution Facility,${d(-4)},${d(26)},27400,
IMS-2026-0431,Apex Commercial Builders,Riverside Medical Center,${d(-26)},${d(4)},80000,8000
IMS-2026-0448,Harbor View Mechanical,Riverside Medical Center,${d(-4)},${d(26)},12900,0
IMS-2026-0449,Sterling Facilities Group,Greenfield Industrial Complex,06/31/2026,${d(30)},19750,0
IMS-2026-0450,Westbridge Construction,Greenfield Industrial Complex,${d(-6)},${d(24)},9800,980
IMS-2026-0451,Sterling Facilities Group,Greenfield Industrial Complex,${d(-2)},${d(28)},-5200,0
IMS-2026-0452,Summit Property Development,Westlake Distribution Facility,${d(-2)},${d(28)},8000,9500`

function parseCSV(text: string) {
  const rows: string[][] = []
  for (const line of text.trim().split(/\r?\n/)) {
    const cells: string[] = []; let cur = '', q = false
    for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { cells.push(cur.trim()); cur = '' } else cur += ch }
    cells.push(cur.trim()); rows.push(cells)
  }
  return { headers: rows[0] ?? [], rows: rows.slice(1).filter((r) => r.some(Boolean)) }
}
const validDate = isValidISO

function downloadRejected(headers: string[], rows: string[][], reasons: string[]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
  const csv = [[...headers, 'Rejection reason'], ...rows.map((r, i) => [...r, reasons[i]])].map((r) => r.map(esc).join(',')).join('\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'rejected-rows.csv'; a.click()
}

export function ImportModal() {
  const { importOpen, setImportOpen } = useApp()
  if (!importOpen) return null
  return <ImportFlow onClose={() => setImportOpen(false)} />
}

function ImportFlow({ onClose }: { onClose: () => void }) {
  const { invoices, customers, projects, addInvoices } = useApp()
  const [step, setStep] = useState(0)
  const [file, setFile] = useState<{ name: string; text: string } | null>(null)
  const [map, setMap] = useState<Record<FKey, string>>({} as any)
  const parsed = useMemo(() => (file ? parseCSV(file.text) : null), [file])

  const load = (name: string, text: string) => {
    const p = parseCSV(text)
    const m: any = {}
    for (const f of FIELDS) { const h = p.headers.find((h) => !Object.values(m).includes(h) && f.syn.some((s) => h.toLowerCase().includes(s))); if (h) m[f.key] = h }
    // prefer exact "Invoice date" vs "Date"
    setMap(m); setFile({ name, text }); setStep(1)
  }
  const missing = FIELDS.filter((f) => f.req && !map[f.key])

  const results = useMemo(() => {
    if (!parsed) return []
    const seen = new Set<string>()
    return parsed.rows.map((r, idx) => {
      const g = (k: FKey) => (map[k] ? r[parsed.headers.indexOf(map[k])] ?? '' : '')
      const errors: string[] = [], warnings: string[] = []
      const id = g('id')
      if (!id) errors.push('Missing invoice number')
      else if (invoices.some((i) => i.id === id) || seen.has(id)) errors.push('Duplicate invoice number')
      seen.add(id)
      const cust = customers.find((c) => c.name.toLowerCase() === g('customer').toLowerCase())
      if (!cust) errors.push(`Unknown customer “${g('customer')}”`)
      const proj = projects.find((p) => p.name.toLowerCase() === g('project').toLowerCase())
      if (!proj) errors.push(`Unknown project “${g('project')}”`)
      else if (cust && proj.customerId !== cust.id) warnings.push('Project is normally billed to a different customer')
      const date = g('date'), due = g('due')
      if (!validDate(date)) errors.push(`Invalid invoice date “${date}” (use YYYY-MM-DD)`)
      if (!validDate(due)) errors.push(`Invalid due date “${due}”`)
      else if (validDate(date) && due < date) errors.push('Due date is before invoice date')
      const num = (v: string) => (v.trim() === '' ? NaN : Number(v.replace(/[$,\s]/g, '')))
      const amount = num(g('amount'))
      if (Number.isNaN(amount)) errors.push(`Amount “${g('amount')}” is not a number`)
      else if (amount < 0) errors.push('Amount cannot be negative')
      else if (amount === 0) errors.push('Amount must be greater than zero')
      const retRaw = g('retainage')
      const ret = retRaw.trim() === '' ? 0 : num(retRaw)
      if (retRaw.trim() === '' && map.retainage) warnings.push('Retainage blank, treated as $0')
      if (Number.isNaN(ret)) errors.push(`Retainage “${retRaw}” is not a number`)
      else if (ret < 0) errors.push('Retainage cannot be negative')
      else if (amount > 0 && ret > amount) errors.push('Retainage exceeds the invoice amount')
      else if (ret > amount * 0.15) warnings.push('Retainage above 15% of invoice')
      if (validDate(date) && date > TODAY) warnings.push('Invoice date is in the future')
      const ok = errors.length === 0
      const invoice: Invoice | null = ok ? {
        id, customerId: cust!.id, projectId: proj!.id, date, due, terms: `Net ${Math.max(0, daysBetween(date, due))}`, amount, retainage: ret, retRelease: addDays(due, 90), retState: 'Held', owner: 'Alex Morgan', payments: [], contacts: [],
      } : null
      return { idx, id, cust: cust?.name ?? g('customer'), proj: g('project'), amount, errors, warnings, invoice }
    })
  }, [parsed, map, invoices, customers, projects])
  const good = results.filter((r) => r.invoice)
  const steps = ['Upload', 'Map columns', 'Preview & confirm']

  return (
    <Modal open onClose={onClose} width="max-w-3xl" title="Import invoices from CSV" sub="Simulated import. Nothing leaves your browser and no accounting system is contacted."
      footer={<>
        {step > 0 && <Button onClick={() => setStep(step - 1)} className="mr-auto">Back</Button>}
        <Button onClick={onClose}>Cancel</Button>
        {step === 1 && <Button variant="primary" disabled={missing.length > 0} onClick={() => setStep(2)}>Preview rows</Button>}
        {step === 2 && <Button variant="primary" disabled={good.length === 0} onClick={() => { addInvoices(good.map((g) => g.invoice!), 'csv'); onClose() }}>Import {good.length} valid {good.length === 1 ? 'invoice' : 'invoices'}</Button>}
      </>}>
      <ol className="mb-5 flex items-center gap-2 text-[12.5px]">
        {steps.map((s, i) => (
          <li key={s} className="flex items-center gap-2"><span className={cx('flex size-5 items-center justify-center rounded-full text-[11px] font-semibold', i <= step ? 'bg-navy text-white' : 'bg-slate-100 text-mute')}>{i + 1}</span><span className={i === step ? 'font-medium' : 'text-mute'}>{s}</span>{i < 2 && <span className="mx-1 h-px w-6 bg-line" />}</li>
        ))}
      </ol>
      {step === 0 && (
        <div className="space-y-5">
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; f && f.text().then((t) => load(f.name, t)) }} className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-line bg-slate-50/60 px-6 py-10 text-center hover:border-slate-300">
            <Upload size={22} className="text-mute" />
            <span className="mt-3 text-[14px] font-medium">Drop a CSV file here, or click to browse</span>
            <span className="mt-1 text-[12.5px] text-mute">.csv up to 5 MB · parsed locally</span>
            <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; f && f.text().then((t) => load(f.name, t)) }} />
          </label>
          <div className="flex items-center justify-between rounded-xl border border-line p-4">
            <div className="flex items-center gap-3"><FileSpreadsheet size={20} className="text-emerald-600" /><div><div className="text-[13.5px] font-medium">No file handy?</div><div className="text-[12.5px] text-mute">Load a sample with deliberate errors to see validation.</div></div></div>
            <Button onClick={() => load('sample-billings.csv', sampleCSV())}>Use sample file</Button>
          </div>
          <div>
            <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-mute">Required columns</h4>
            <div className="flex flex-wrap gap-1.5">
              {FIELDS.map((f) => <span key={f.key} className={cx('rounded-md px-2 py-1 text-[12.5px] ring-1 ring-inset', f.req ? 'bg-slate-50 font-medium ring-slate-200' : 'text-mute ring-line')}>{f.label}{f.req ? '' : ' (optional)'}</span>)}
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-mute">Dates as YYYY-MM-DD. Customer and project names must match existing records. Column headers can be named anything; you will map them next.</p>
          </div>
        </div>
      )}
      {step === 1 && parsed && (
        <div className="space-y-4">
          <p className="text-[13px] text-mute"><b className="text-ink">{file!.name}</b> · {parsed.rows.length} rows detected. Match each CollectFlow field to a column.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <Field key={f.key} label={`${f.label}${f.req ? ' *' : ''}`}>
                <Select width="w-full" className="w-full justify-between" value={map[f.key] ?? ''} onChange={(v) => setMap({ ...map, [f.key]: v })} options={[{ value: '', label: f.req ? 'Select column…' : 'Not mapped' }, ...parsed.headers.map((h) => ({ value: h, label: h }))]} />
              </Field>
            ))}
          </div>
          {missing.length > 0 && <p className="flex items-center gap-2 text-[12.5px] text-amber-700"><AlertTriangle size={14} />Map required fields: {missing.map((m) => m.label).join(', ')}</p>}
        </div>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            {[['Rows', results.length, ''], ['Ready to import', good.length, 'text-emerald-700'], ['Skipped (errors)', results.length - good.length, results.length - good.length ? 'text-red-600' : '']].map(([l, v, c]) => (
              <div key={l as string} className="rounded-lg border border-line p-3"><div className={cx('text-[20px] font-semibold tnum', c as string)}>{v}</div><div className="text-[12px] text-mute">{l}</div></div>
            ))}
          </div>
          <TableWrap>
            <thead><tr><Th>Row</Th><Th>Invoice</Th><Th>Customer</Th><Th right>Amount</Th><Th>Validation</Th></tr></thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.idx} className={r.errors.length ? 'bg-red-50/40' : ''}>
                  <Td className="text-mute">{r.idx + 1}</Td><Td className="font-medium">{r.id || '—'}</Td><Td>{r.cust}</Td><Td right>{r.amount ? usd(r.amount) : '—'}</Td>
                  <Td className="!whitespace-normal">
                    {r.errors.map((e) => <div key={e} className="flex items-start gap-1.5 text-red-700"><XCircle size={13} className="mt-0.5 shrink-0" />{e}</div>)}
                    {r.warnings.map((e) => <div key={e} className="flex items-start gap-1.5 text-amber-700"><AlertTriangle size={13} className="mt-0.5 shrink-0" />{e}</div>)}
                    {!r.errors.length && !r.warnings.length && <span className="flex items-center gap-1.5 text-emerald-700"><CheckCircle2 size={13} />Valid</span>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          {results.length > good.length && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-[12.5px] text-red-800">
              <span><b>{results.length - good.length} row{results.length - good.length === 1 ? '' : 's'} will not be imported.</b> Nothing is dropped silently: each reason is listed above. Fix them in your file and re-upload, or download the rejected rows.</span>
              <Button size="sm" onClick={() => downloadRejected(parsed!.headers, results.filter((r) => !r.invoice).map((r) => parsed!.rows[r.idx]), results.filter((r) => !r.invoice).map((r) => r.errors.join('; ')))}>Download rejected rows</Button>
            </div>
          )}
          <p className="text-[12.5px] text-mute">Rows with warnings import as shown. Imported invoices are stored locally in this prototype and appear immediately in Invoices, Projects, Customers and Overview. No accounting system is contacted or synchronised.</p>
        </div>
      )}
    </Modal>
  )
}

export function AddInvoiceModal() {
  const { addOpen, setAddOpen, customers, projects, invoices, addInvoices } = useApp()
  const [f, setF] = useState({ id: '', customerId: 'c1', projectId: 'p1', date: TODAY, due: addDays(TODAY, 30), amount: '', ret: '' })
  if (!addOpen) return null
  const proj = projects.filter((p) => p.customerId === f.customerId)
  const dup = invoices.some((i) => i.id === f.id)
  const amt = Number(f.amount), ret = Number(f.ret) || 0
  const err = !f.id.trim() ? 'Enter an invoice number' : dup ? 'Invoice number already exists' : !proj.length ? 'This customer has no project' : !(amt > 0) ? 'Enter an amount greater than zero' : ret > amt ? 'Retainage exceeds invoice amount' : !isValidISO(f.date) || !isValidISO(f.due) ? 'Enter valid dates' : f.due < f.date ? 'Due date precedes invoice date' : ''
  return (
    <Modal open onClose={() => setAddOpen(false)} title="Add invoice" sub="Create a single invoice manually" width="max-w-lg"
      footer={<><span className="mr-auto text-[12.5px] text-red-600">{err}</span><Button onClick={() => setAddOpen(false)}>Cancel</Button><Button variant="primary" disabled={!!err} onClick={() => {
        const amount = amt
        addInvoices([{ id: f.id.trim(), customerId: f.customerId, projectId: proj[0]?.id ?? f.projectId, date: f.date, due: f.due, terms: `Net ${daysBetween(f.date, f.due)}`, amount, retainage: ret, retRelease: addDays(f.due, 90), retState: 'Held', owner: 'Alex Morgan', payments: [], contacts: [] }], 'manual'); setAddOpen(false)
      }}>Create invoice</Button></>}>
      <div className="space-y-4">
        <Field label="Invoice number"><input className={inputCls} placeholder="IMS-2026-0453" value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Customer"><select className={inputCls} value={f.customerId} onChange={(e) => setF({ ...f, customerId: e.target.value, projectId: projects.find((p) => p.customerId === e.target.value)?.id ?? '' })}>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Project"><select className={inputCls} value={f.projectId} onChange={(e) => setF({ ...f, projectId: e.target.value })}>{proj.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Invoice date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Due date"><input type="date" className={inputCls} value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
          <Field label="Invoice amount"><input className={inputCls} inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, '') })} placeholder="0" /></Field>
          <Field label="Retainage withheld"><input className={inputCls} inputMode="numeric" value={f.ret} onChange={(e) => setF({ ...f, ret: e.target.value.replace(/\D/g, '') })} placeholder="0" /></Field>
        </div>
      </div>
    </Modal>
  )
}
