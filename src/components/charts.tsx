import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { usd, cx } from '../lib/format'

export function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(600)
  useLayoutEffect(() => {
    if (!ref.current) return
    setW(Math.max(260, ref.current.getBoundingClientRect().width))
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

export type Series = { name: string; color: string; values: number[]; dashed?: boolean }
export function LineChart({ labels, series, height = 260, area = true }: { labels: string[]; series: Series[]; height?: number; area?: boolean }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState<number | null>(null)
  const pad = { l: 46, r: 14, t: 14, b: 26 }
  const max = Math.ceil(Math.max(...series.flatMap((s) => s.values)) / 50000) * 50000
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b
  const x = (i: number) => pad.l + (i / (labels.length - 1)) * iw
  const y = (v: number) => pad.t + ih - (v / max) * ih
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)
  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      <svg className="absolute left-0 top-0" width={w} height={height} onMouseLeave={() => setHover(null)} onMouseMove={(e) => {
        const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
        const i = Math.round(((e.clientX - r.left - pad.l) / iw) * (labels.length - 1))
        setHover(Math.min(labels.length - 1, Math.max(0, i)))
      }}>
        {ticks.map((t) => (
          <g key={t}><line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="#eef0f4" /><text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#98a2b8">{usd(t, { compact: true })}</text></g>
        ))}
        {labels.map((l, i) => <text key={l} x={x(i)} y={height - 6} textAnchor="middle" fontSize="11.5" fill="#6b7690">{l}</text>)}
        {series.map((s, si) => {
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`)
          return (
            <g key={s.name}>
              {area && si === 0 && <polygon points={`${x(0)},${y(0)} ${pts.join(' ')} ${x(labels.length - 1)},${y(0)}`} fill={s.color} opacity="0.07" />}
              <polyline points={pts.join(' ')} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? '4 4' : undefined} />
              {s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 5 : 3} fill="#fff" stroke={s.color} strokeWidth="2" />)}
            </g>
          )
        })}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="#cbd2e0" strokeDasharray="3 3" />}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border border-line bg-white p-2.5 text-[12px] shadow-lg" style={{ left: Math.min(w - 170, Math.max(0, x(hover) + 10)) }}>
          <div className="mb-1 font-semibold">{labels[hover]}</div>
          {series.map((s) => <div key={s.name} className="flex items-center justify-between gap-4"><span className="flex items-center gap-1.5 text-mute"><i className="size-2 rounded-full" style={{ background: s.color }} />{s.name}</span><b className="tnum">{usd(s.values[hover])}</b></div>)}
        </div>
      )}
    </div>
  )
}

export function HBars({ rows, format = (n: number) => usd(n), onClick }: { rows: { label: string; sub?: string; value: number; color?: string; value2?: number }[]; format?: (n: number) => string; onClick?: (label: string) => void }) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <div className="space-y-3.5">
      {rows.map((r) => (
        <div key={r.label} onClick={() => onClick?.(r.label)} className={cx(onClick && 'cursor-pointer')}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]"><span className="truncate font-medium">{r.label}{r.sub && <span className="ml-2 text-[12px] font-normal text-mute">{r.sub}</span>}</span><span className="tnum font-medium">{format(r.value)}</span></div>
          <div className="relative h-2 rounded-full bg-slate-100">
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.color ?? '#10224a' }} />
            {r.value2 !== undefined && <div className="absolute inset-y-0 left-0 rounded-full bg-red-500" style={{ width: `${(r.value2 / max) * 100}%` }} />}
          </div>
        </div>
      ))}
    </div>
  )
}

export function ColumnChart({ data, height = 220, format = (n: number) => usd(n, { compact: true }), onClick }: { data: { label: string; value: number; color: string; sub?: string }[]; height?: number; format?: (n: number) => string; onClick?: (i: number) => void }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  const total = data.reduce((s, d) => s + d.value, 0) || 1
  return (
    <div>
      <div className="flex items-end gap-3 sm:gap-5" style={{ height }}>
        {data.map((d, i) => (
          <button key={d.label} onClick={() => onClick?.(i)} className="group flex h-full flex-1 flex-col justify-end text-center">
            <span className="mb-1.5 text-[12.5px] font-semibold tnum">{format(d.value)}</span>
            <span className="w-full rounded-t-md transition-opacity group-hover:opacity-80" style={{ height: `${Math.max(4, (d.value / max) * (height - 28))}px`, background: d.color }} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-3 sm:gap-5">
        {data.map((d) => <div key={d.label} className="flex-1 text-center"><div className="text-[12px] font-medium">{d.label}</div><div className="text-[11.5px] text-mute tnum">{Math.round((d.value / total) * 100)}%</div></div>)}
      </div>
    </div>
  )
}

export function StackedBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1
  return <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">{parts.map((p) => <div key={p.label} title={`${p.label}: ${usd(p.value)}`} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />)}</div>
}

export function Donut({ parts, size = 160, center }: { parts: { label: string; value: number; color: string }[]; size?: number; center?: { top: string; bottom: string } }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1
  const r = size / 2 - 12, c = 2 * Math.PI * r
  let off = 0
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f3f7" strokeWidth="16" />
        {parts.map((p) => { const len = (p.value / total) * c; const el = <circle key={p.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth="16" strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-off} />; off += len; return el })}
      </svg>
      {center && <div className="absolute inset-0 flex flex-col items-center justify-center"><div className="text-[18px] font-semibold tnum">{center.top}</div><div className="text-[11.5px] text-mute">{center.bottom}</div></div>}
    </div>
  )
}
