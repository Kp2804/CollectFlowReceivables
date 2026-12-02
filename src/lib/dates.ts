// Single source of truth for dates. All dates in the app are ISO 'YYYY-MM-DD' strings in local time.
const p2 = (n: number) => String(n).padStart(2, '0')
export const toISO = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const todayISO = () => toISO(new Date())
const utc = (s: string) => { const [y, m, d] = s.split('-').map(Number); const t = new Date(0); t.setUTCFullYear(y, m - 1, d); return t.getTime() }
export const isValidISO = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number)
  const t = new Date(utc(s))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}
/** whole days from a to b (positive when b is later). DST/timezone safe. */
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 864e5)
export const addDays = (s: string, n: number) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10)
export const startOfMonth = (s: string) => s.slice(0, 8) + '01'
export const startOfYear = (s: string) => s.slice(0, 4) + '-01-01'
export const monthKey = (s: string) => s.slice(0, 7)
export const addMonths = (key: string, n: number) => {
  const [y, m] = key.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1 + n, 1))
  return `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}`
}
export const monthLabel = (key: string, withYear = false) =>
  new Date(utc(key + '-01')).toLocaleDateString('en-US', { month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' })
export const lastMonths = (today: string, n: number) => Array.from({ length: n }, (_, i) => addMonths(monthKey(today), i - (n - 1)))
export const TODAY = todayISO()
export type RangeKey = 'ytd' | '90' | '30' | 'month' | 'all'
/** Inclusive calendar-day windows, ending today (today plus the preceding N−1 days). */
export const rangeStart = (k: RangeKey, today = todayISO()) =>
  ({ ytd: startOfYear(today), '90': addDays(today, -89), '30': addDays(today, -29), month: startOfMonth(today), all: '0001-01-01' })[k]
