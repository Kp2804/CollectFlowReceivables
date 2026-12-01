import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { ChevronDown, Check, X, Search } from 'lucide-react'
import { cx, initials } from '../lib/format'
import type { Tone } from '../lib/derive'

export const toneCls: Record<Tone, string> = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200', amber: 'bg-amber-50 text-amber-800 ring-amber-200', red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200', purple: 'bg-violet-50 text-violet-700 ring-violet-200', green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}
export const dotCls: Record<Tone, string> = { slate: 'bg-slate-400', amber: 'bg-amber-500', red: 'bg-red-500', blue: 'bg-sky-500', purple: 'bg-violet-500', green: 'bg-emerald-500' }

export function Badge({ tone = 'slate', children, dot = true }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ring-1 ring-inset', toneCls[tone])}>
      {dot && <span className={cx('size-1.5 rounded-full', dotCls[tone])} />}
      {children}
    </span>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; icon?: ReactNode }
export function Button({ variant = 'secondary', size = 'md', icon, className, children, ...p }: BtnProps) {
  const v = {
    primary: 'bg-navy text-white hover:bg-[#1a3266] shadow-sm',
    secondary: 'bg-white text-ink border border-line hover:bg-slate-50 shadow-[0_1px_0_rgba(16,34,74,0.04)]',
    ghost: 'text-ink2 hover:bg-slate-100',
    danger: 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
  }[variant]
  return (
    <button {...p} className={cx('inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:opacity-50', size === 'sm' ? 'h-8 px-2.5 text-[13px]' : 'h-9 px-3.5 text-[13.5px]', v, className)}>
      {icon}
      {children}
    </button>
  )
}

export const Card = ({ children, className, pad = true }: { children: ReactNode; className?: string; pad?: boolean }) => (
  <section className={cx('rounded-xl border border-line bg-white', pad && 'p-5', className)}>{children}</section>
)
export const CardHeader = ({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) => (
  <div className="mb-4 flex items-start justify-between gap-3">
    <div>
      <h3 className="text-[14.5px] font-semibold tracking-tight text-ink">{title}</h3>
      {sub && <p className="mt-0.5 text-[12.5px] text-mute">{sub}</p>}
    </div>
    {action}
  </div>
)
export const SectionTitle = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="mb-3 mt-6 flex items-center justify-between first:mt-0"><h4 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-mute">{children}</h4>{action}</div>
)

export function useOutside(cb: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && cb()
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  })
  return ref
}

export function Popover({ trigger, children, align = 'left', width = 'w-60' }: { trigger: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; width?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useOutside(() => setOpen(false))
  return (
    <div className="relative" ref={ref}>
      {trigger(open, () => setOpen((o) => !o))}
      {open && <div className={cx('absolute z-50 mt-1.5 rounded-xl border border-line bg-white p-1 shadow-[0_8px_30px_rgba(16,34,74,0.12)]', width, align === 'right' ? 'right-0' : 'left-0')}>{children(() => setOpen(false))}</div>}
    </div>
  )
}
export const MenuItem = ({ children, onClick, active, danger, icon }: { children: ReactNode; onClick?: () => void; active?: boolean; danger?: boolean; icon?: ReactNode }) => (
  <button onClick={onClick} className={cx('flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-slate-50', danger ? 'text-red-700' : 'text-ink', active && 'font-medium')}>
    {icon && <span className="text-mute">{icon}</span>}
    <span className="flex-1 truncate">{children}</span>
    {active && <Check size={14} className="text-emerald-600" />}
  </button>
)

export function Select<T extends string>({ value, onChange, options, label, className, width = 'w-56' }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label?: string; className?: string; width?: string }) {
  const cur = options.find((o) => o.value === value)
  return (
    <Popover width={width} trigger={(open, toggle) => (
      <button onClick={toggle} className={cx('flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[13px] hover:bg-slate-50', open && 'ring-2 ring-navy/10', className)}>
        {label && <span className="text-mute">{label}</span>}
        <span className="max-w-[160px] truncate font-medium">{cur?.label}</span>
        <ChevronDown size={14} className="text-mute" />
      </button>
    )}>
      {(close) => <div className="max-h-72 overflow-auto">{options.map((o) => <MenuItem key={o.value} active={o.value === value} onClick={() => { onChange(o.value); close() }}>{o.label}</MenuItem>)}</div>}
    </Popover>
  )
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cx('relative', className)}>
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-[13px] outline-none placeholder:text-faint focus:ring-2 focus:ring-navy/10" />
    </div>
  )
}

export const inputCls = 'h-9 w-full rounded-lg border border-line bg-white px-3 text-[13.5px] outline-none placeholder:text-faint focus:border-slate-300 focus:ring-2 focus:ring-navy/10'
export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <label className="block"><span className="mb-1.5 block text-[12.5px] font-medium text-ink2">{label}</span>{children}{hint && <span className="mt-1 block text-[12px] text-mute">{hint}</span>}</label>
)

export function Modal({ open, onClose, title, sub, children, footer, width = 'max-w-xl' }: { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; footer?: ReactNode; width?: string }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className={cx('relative flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-line bg-white shadow-2xl sm:rounded-2xl', width)}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div><h2 className="text-[16px] font-semibold tracking-tight">{title}</h2>{sub && <p className="mt-0.5 text-[13px] text-mute">{sub}</p>}</div>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-mute hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="overflow-auto px-6 py-5">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 border-t border-line bg-slate-50/60 px-6 py-3.5 sm:rounded-b-2xl">{footer}</div>}
      </div>
    </div>
  )
}

export function Drawer({ open, onClose, children, width = 'max-w-[680px]' }: { open: boolean; onClose: () => void; children: ReactNode; width?: string }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} />
      <aside className={cx('absolute right-0 top-0 flex h-full w-full flex-col border-l border-line bg-white shadow-2xl', width)}>{children}</aside>
    </div>
  )
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button key={t.value} onClick={() => onChange(t.value)} className={cx('-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-medium', value === t.value ? 'border-navy text-ink' : 'border-transparent text-mute hover:text-ink')}>
          {t.label}
          {t.count !== undefined && <span className={cx('rounded-full px-1.5 py-px text-[11.5px] tnum', value === t.value ? 'bg-navy text-white' : 'bg-slate-100 text-ink2')}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}
export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
      {options.map((o) => <button key={o.value} onClick={() => onChange(o.value)} className={cx('rounded-md px-3 py-1.5 text-[13px] font-medium', value === o.value ? 'bg-white text-ink shadow-sm' : 'text-mute hover:text-ink')}>{o.label}</button>)}
    </div>
  )
}

export const Avatar = ({ name, size = 28 }: { name: string; size?: number }) => (
  <span style={{ width: size, height: size, fontSize: size * 0.4 }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-ink2 ring-1 ring-inset ring-slate-200">{initials(name)}</span>
)

export const Th = ({ children, right, className }: { children?: ReactNode; right?: boolean; className?: string }) => (
  <th className={cx('whitespace-nowrap border-b border-line bg-slate-50/70 px-4 py-2.5 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-mute', right ? 'text-right' : 'text-left', className)}>{children}</th>
)
export const Td = ({ children, right, className }: { children?: ReactNode; right?: boolean; className?: string }) => (
  <td className={cx('whitespace-nowrap border-b border-line/70 px-4 py-3 text-[13px]', right && 'text-right tnum', className)}>{children}</td>
)
export const TableWrap = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cx('overflow-x-auto rounded-xl border border-line bg-white', className)}><table className="w-full border-separate border-spacing-0">{children}</table></div>
)
export const Empty = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="flex flex-col items-center justify-center px-6 py-14 text-center"><p className="text-[14px] font-medium">{title}</p>{sub && <p className="mt-1 text-[13px] text-mute">{sub}</p>}</div>
)

export function Progress({ value, tone = 'bg-emerald-500', className }: { value: number; tone?: string; className?: string }) {
  return <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-slate-100', className)}><div className={cx('h-full rounded-full', tone)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>
}

export function StatCard({ label, value, sub, delta, good, onClick, spark }: { label: string; value: string; sub?: ReactNode; delta?: string; good?: boolean; onClick?: () => void; spark?: number[] }) {
  const Comp: any = onClick ? 'button' : 'div'
  return (
    <Comp onClick={onClick} className={cx('rounded-xl border border-line bg-white p-5 text-left', onClick && 'transition-colors hover:border-slate-300')}>
      <div className="flex items-center justify-between"><span className="text-[13px] font-medium text-mute">{label}</span>{spark && <Spark data={spark} good={good} />}</div>
      <div className="mt-2 text-[26px] font-semibold leading-none tracking-tight tnum">{value}</div>
      <div className="mt-3 flex items-center gap-2 text-[12.5px]">
        {delta && <span className={cx('inline-flex items-center rounded-md px-1.5 py-0.5 font-medium tnum', good ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700')}>{delta}</span>}
        {sub && <span className="text-mute">{sub}</span>}
      </div>
    </Comp>
  )
}
function Spark({ data, good }: { data: number[]; good?: boolean }) {
  const max = Math.max(...data), min = Math.min(...data)
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 56},${18 - ((v - min) / (max - min || 1)) * 16}`).join(' ')
  return <svg width="56" height="20" viewBox="0 0 56 20"><polyline points={pts} fill="none" stroke={good ? '#059669' : '#dc2626'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

export function Toasts({ toasts }: { toasts: { id: number; text: string; tone?: string }[] }) {
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div key={t.id} role="status" className={`pointer-events-auto flex items-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-medium text-white shadow-lg ${t.tone === 'error' ? 'bg-red-700' : 'bg-ink'}`}>{t.tone === 'error' ? <X size={15} /> : <Check size={15} className="text-emerald-400" />}{t.text}</div>
      ))}
    </div>
  )
}

export const KV = ({ k, v }: { k: string; v: ReactNode }) => (
  <div><dt className="text-[12px] text-mute">{k}</dt><dd className="mt-0.5 text-[13.5px] font-medium text-ink tnum">{v}</dd></div>
)

export function Timeline({ items }: { items: { id: string; title: ReactNode; sub?: ReactNode; date: string; tone?: Tone }[] }) {
  if (!items.length) return <p className="text-[13px] text-mute">Nothing recorded yet.</p>
  return (
    <ol className="relative ml-1.5 border-l border-line">
      {items.map((i) => (
        <li key={i.id} className="relative pb-4 pl-5 last:pb-0">
          <span className={cx('absolute -left-[5px] top-1.5 size-2.5 rounded-full ring-2 ring-white', dotCls[i.tone ?? 'slate'])} />
          <div className="flex items-start justify-between gap-3"><div className="text-[13px] font-medium">{i.title}</div><span className="shrink-0 text-[12px] text-mute">{i.date}</span></div>
          {i.sub && <div className="mt-0.5 text-[12.5px] text-mute">{i.sub}</div>}
        </li>
      ))}
    </ol>
  )
}
