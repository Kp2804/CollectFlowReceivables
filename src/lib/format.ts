export const TODAY = '2025-06-16'
const d = (s: string) => new Date(s + 'T00:00:00')
export const daysBetween = (a: string, b: string) => Math.round((d(b).getTime() - d(a).getTime()) / 864e5)
export const addDays = (s: string, n: number) => {
  const x = d(s)
  x.setDate(x.getDate() + n)
  return x.toISOString().slice(0, 10)
}
export const usd = (n: number, opts: { compact?: boolean; cents?: boolean } = {}) => {
  if (opts.compact && Math.abs(n) >= 1000) return '$' + (n / 1000).toFixed(Math.abs(n) >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k'
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: opts.cents ? 2 : 0, maximumFractionDigits: opts.cents ? 2 : 0 })
}
export const fmtDate = (s?: string) => (s ? d(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—')
export const shortDate = (s?: string) => (s ? d(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—')
export const relDay = (s: string) => {
  const n = daysBetween(s, TODAY)
  return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n === -1 ? 'Tomorrow' : n > 0 ? `${n} days ago` : `In ${-n} days`
}
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const initials = (n: string) => n.split(' ').map((x) => x[0]).slice(0, 2).join('')
