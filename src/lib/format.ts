import { TODAY, todayISO, daysBetween, addDays } from './dates'
export { TODAY, daysBetween, addDays }
const dd = (s: string) => new Date(s + 'T00:00:00Z')
export const usd = (n: number, opts: { compact?: boolean; cents?: boolean } = {}) => {
  if (opts.compact && Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(2).replace(/0$/, '').replace(/\.0$/, '') + 'M'
  if (opts.compact && Math.abs(n) >= 1000) return '$' + (n / 1000).toFixed(Math.abs(n) >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k'
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: opts.cents ? 2 : 0, maximumFractionDigits: opts.cents ? 2 : 0 })
}
export const fmtDate = (s?: string) => (s ? dd(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '—')
export const shortDate = (s?: string) => (s ? dd(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '—')
export const longMD = (s: string) => dd(s).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })
export const relDay = (s: string) => {
  const n = daysBetween(s, todayISO())
  return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n === -1 ? 'Tomorrow' : n > 0 ? `${n} days ago` : `In ${-n} days`
}
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const initials = (n: string) => n.split(' ').map((x) => x[0]).slice(0, 2).join('')
