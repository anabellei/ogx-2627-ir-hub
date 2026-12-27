// Shared by server and browser: no database or Node code in here.
import { SIDES, type Side } from './sides.ts'

export type Program = {
  id: number; country: string; host: string; name: string; weeks: number | null; requirement: string | null
  details_url: string | null; fee: number; link: string; deadline: string; start_date: string | null; end_date: string | null
  accommodation: boolean; transportation: boolean; meals: string; status: string; sdg: string
  product: Side; field: string; work_type: string; salary: string; about: string; updated_by: string; updated_at: string
}
export type Price = {
  id: number; country: string; visa: number | null; flight: number | null; insurance: number | null
  fee_low: number | null; fee_high: number | null; admin_fee: number; link: string | null; visa_note: string
}
export type Entry = { id: number; section: string; title: string; body: string; grp: string; url: string | null; date: string | null; position: number }

/** Fits when the project both starts and ends inside the dates. An empty date means no limit on that side. */
export const inRange = (p: Pick<Program, 'start_date' | 'end_date'>, from: string, to: string) =>
  (!from && !to) || (!!p.start_date && !!p.end_date && p.end_date >= p.start_date && (!from || p.start_date >= from) && (!to || p.end_date <= to))

export type Country = { id: number; name: string; intro: string; position: number; visible: boolean }

export const MEALS = ['Not Included', 'Covered (1x/day)', 'Covered (2x/day)', 'Covered (3x/day)']
export const STATUSES = ['Slot Available', 'Closed']
export const WORK_TYPES = ['On-site', 'Partly remote', 'Remote']

export const REGIONS: Record<string, string[]> = {
  'Southeast Asia': ['Vietnam', 'Thailand', 'Malaysia', 'Philippines', 'Cambodia', 'Laos', 'Myanmar', 'Singapore'],
  'East and South Asia': ['Taiwan', 'South Korea', 'India', 'Sri Lanka', 'Japan', 'China', 'Hong Kong', 'Mongolia', 'Nepal', 'Bangladesh', 'Pakistan'],
  Europe: ['Azerbaijan', 'Croatia', 'Czech Republic', 'Georgia', 'Germany', 'Greece', 'Hungary', 'Italy', 'Poland', 'Portugal', 'Romania', 'Serbia', 'Slovakia', 'Spain', 'Turkey', 'Ukraine'],
  'Middle East and Africa': ['Egypt', 'Tunisia', 'Morocco', 'Algeria', 'Jordan', 'Lebanon', 'Kenya', 'Ghana', 'Nigeria', 'South Africa'],
}
export const regionOf = (country: string) => Object.keys(REGIONS).find((r) => REGIONS[r].includes(country)) ?? 'Other'
export const regionClass = (country: string) => `r${Object.keys(REGIONS).indexOf(regionOf(country))}`

export const todayJakarta = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

const day = (d: string) => Date.parse(d + 'T00:00:00Z') / 86400000
export const daysBetween = (a: string, b: string) => Math.round(day(b) - day(a))

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const fmtDate = (d: string | null) => {
  if (!d) return 'TBA'
  const [y, m, dd] = d.split('-')
  return `${+dd} ${MONTHS[+m - 1]} ${y}`
}
export const fmtRp = (n: number | null) => (n == null ? 'TBA' : 'Rp' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'))

export type State = 'open' | 'closed' | 'expired'
/** The deadline day itself still counts as open. */
export const stateOf = (p: Pick<Program, 'deadline' | 'status'>, today: string): State =>
  p.deadline < today ? 'expired' : p.status === 'Closed' ? 'closed' : 'open'

export const weeksOf = (p: Pick<Program, 'weeks' | 'start_date' | 'end_date'>) =>
  p.weeks ?? (p.start_date && p.end_date && p.end_date > p.start_date ? Math.round(daysBetween(p.start_date, p.end_date) / 7) : null)

export const closesIn = (deadline: string, today: string) => {
  const n = daysBetween(today, deadline)
  return n < 0 ? 'Expired' : n === 0 ? 'Closes today' : n === 1 ? 'Closes tomorrow' : `Closes in ${n} days`
}

/** What you can sort by, then what ascending and descending mean for it. */
export const COLUMNS = {
  deadline: ['Deadline', 'soonest first', 'latest first'],
  start: ['Start date', 'soonest first', 'latest first'],
  country: ['Country', 'A to Z', 'Z to A'],
  name: ['Project name', 'A to Z', 'Z to A'],
  fee: ['Project fee', 'lowest first', 'highest first'],
  weeks: ['Duration', 'shortest first', 'longest first'],
  added: ['Date added', 'oldest first', 'newest first'],
} as const
export type Column = keyof typeof COLUMNS
export type Sort = { by: Column; down: boolean }

const compare: Record<Column, (a: Program, b: Program) => number> = {
  deadline: (a, b) => a.deadline.localeCompare(b.deadline),
  start: (a, b) => (a.start_date ?? '9999').localeCompare(b.start_date ?? '9999'),
  fee: (a, b) => a.fee - b.fee,
  name: (a, b) => a.name.localeCompare(b.name),
  weeks: (a, b) => (weeksOf(a) ?? 99) - (weeksOf(b) ?? 99),
  country: (a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name),
  added: (a, b) => a.id - b.id,
}
const rank: Record<State, number> = { open: 0, closed: 1, expired: 2 }

/** Programs you can still apply to always come before closed and expired ones. */
export const sortPrograms = <P extends Program>(list: P[], sort: Sort, today: string) =>
  [...list].sort((a, b) => rank[stateOf(a, today)] - rank[stateOf(b, today)] || compare[sort.by](a, b) * (sort.down ? -1 : 1) || a.id - b.id)

/** Likely mistakes to show admins. They don't block anything. */
export function warningsFor(p: Program): string[] {
  const w: string[] = []
  if (p.start_date && p.end_date) {
    if (p.end_date <= p.start_date) w.push('Ends before it starts')
  }
  if (p.start_date && p.deadline > p.start_date) w.push('Deadline is after the start date')
  if (p.details_url && /[?&]expirationTimestamp=/.test(p.details_url)) w.push('Details link is temporary and stops working')
  if (p.details_url && /canva\.com\/design\/.*\/edit/.test(p.details_url)) w.push('Details link opens the Canva editor')
  return w
}

export function cleanUrl(v: string): string | null {
  try {
    const u = new URL(v)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null
  } catch {
    return null
  }
}
export const cleanDate = (v: string) => (/^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(day(v)) && new Date(v).toISOString().startsWith(v) ? v : null)
/** Accepts 4500000, 4.500.000 or Rp4.500.000. */
export const cleanRp = (v: string) => {
  const s = v.replace(/^\s*rp\.?/i, '').trim()
  if (!/^\d+$|^\d{1,3}([.,]\d{3})+$/.test(s)) return null
  const n = +s.replace(/[.,]/g, '')
  return n <= 2_000_000_000 ? n : null
}

/** Rp7.4 million: for headlines and charts, where exact amounts are nearby. */
export const fmtShort = (n: number) => `Rp${(Math.round(n / 1e5) / 10).toString()} million`
/** Rp6.9 to 9.2 million */
export const fmtShortRange = (lo: number, hi: number) => (fmtShort(lo) === fmtShort(hi) ? fmtShort(lo) : `${fmtShort(lo).replace(' million', '')} to ${fmtShort(hi).slice(2)}`)
export const fmtRange = (lo: number, hi: number) => (lo === hi ? fmtRp(lo) : `${fmtRp(lo)} to ${fmtRp(hi)}`)
/** A rough exchange rate to two digits: "1 USD is about Rp18.000". Tiny currencies are shown per 1,000. */
export const kurs = (code: string, idr: number) => {
  const [n, v] = idr < 10 ? ['1,000', idr * 1000] : ['1', idr]
  return `${n} ${code} is about ${fmtRp(Number(v.toPrecision(2)))}`
}
export const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const countryHref = (name: string, side: Side = 'gv') => `${SIDES[side].base}/country/${slug(name)}`

/** UN Sustainable Development Goals: its official name and the goal's own color. */
export const GOALS: Record<string, [string, string]> = {
  1: ['No Poverty', '#e5243b'], 2: ['Zero Hunger', '#b5851f'], 3: ['Good Health and Well-being', '#3f8a2e'], 4: ['Quality Education', '#c5192d'],
  5: ['Gender Equality', '#e02d16'], 6: ['Clean Water and Sanitation', '#14829d'], 7: ['Affordable and Clean Energy', '#a37b00'], 8: ['Decent Work and Economic Growth', '#a21942'],
  9: ['Industry, Innovation and Infrastructure', '#c94e14'], 10: ['Reduced Inequalities', '#dd1367'], 11: ['Sustainable Cities and Communities', '#b86a08'],
  12: ['Responsible Consumption and Production', '#97691b'], 13: ['Climate Action', '#3f7e44'], 14: ['Life Below Water', '#0878ad'], 15: ['Life on Land', '#3a8a1b'],
  16: ['Peace, Justice and Strong Institutions', '#00689d'], 17: ['Partnerships for the Goals', '#19486a'],
}
export const goalOf = (sdg: string) => { const n = sdg.match(/\d+/)?.[0] ?? ''; return GOALS[n] ? { n, name: GOALS[n][0], color: GOALS[n][1] } : null }

export type ProgramInput = Omit<Program, 'id' | 'product' | 'updated_by' | 'updated_at'>
/** What our committee charges for a volunteer project. A project's own fee never includes it. */
export const ADMIN_FEE = 3_000_000
/** What our committee charges for an on-site or partly remote internship. Remote ones differ by length. */
const TALENT_FEE = 4_000_000
export function parseProgram(f: Record<string, string>, side: Side = 'gv'): { value: ProgramInput } | { error: string } {
  const g = (k: string) => (f[k] ?? '').trim()
  if (!g('country')) return { error: 'Enter a country.' }
  if (!g('name')) return { error: side === 'gta' ? 'Enter the internship title.' : 'Enter a project name.' }
  const work_type = side === 'gta' && WORK_TYPES.includes(g('work_type')) ? g('work_type') : ''
  const fee = !g('fee') && work_type && work_type !== 'Remote' ? TALENT_FEE : cleanRp(g('fee'))
  if (fee == null && side === 'gta') return { error: 'Enter the program fee, for example 4000000 for on-site or 2500000 for a short remote internship.' }
  if (fee == null) return { error: 'Enter the project fee as a number in rupiah, for example 1700000, or 0 if there isn’t one.' }
  const link = cleanUrl(g('link'))
  if (!link) return { error: 'The project link needs to be a full address starting with https://' }
  const details_url = g('details_url') ? cleanUrl(g('details_url')) : null
  if (g('details_url') && !details_url) return { error: 'The details link needs to be a full address starting with https://' }
  const deadline = cleanDate(g('deadline'))
  if (!deadline) return { error: 'Enter the application deadline.' }
  const start_date = cleanDate(g('start_date'))
  const end_date = cleanDate(g('end_date'))
  if (start_date && end_date && end_date <= start_date) return { error: 'The end date needs to be after the start date.' }
  const weeks = g('weeks') ? Number(g('weeks')) : null
  if (weeks != null && !(Number.isInteger(weeks) && weeks > 0 && weeks <= 78)) return { error: 'Duration needs to be a whole number of weeks.' }
  return {
    value: {
      country: g('country'), host: g('host'), name: g('name'), weeks, requirement: g('requirement') || null, details_url, fee, link,
      deadline, start_date, end_date, accommodation: g('accommodation') === 'on', transportation: g('transportation') === 'on',
      meals: MEALS.includes(g('meals')) ? g('meals') : MEALS[0], status: STATUSES.includes(g('status')) ? g('status') : STATUSES[0], work_type, field: side === 'gta' ? g('field').slice(0, 80) : '', salary: side === 'gta' ? g('salary').slice(0, 80) : '', about: g('about').slice(0, 2000),
      sdg: side === 'gv' && goalOf(g('sdg')) ? `SDG ${goalOf(g('sdg'))!.n}` : '',
    },
  }
}

export function priceTotals(p: Price) {
  const base = (p.visa ?? 0) + (p.flight ?? 0) + (p.insurance ?? 0) + p.admin_fee
  const [feeLow, feeHigh] = [p.fee_low ?? 0, p.fee_high ?? 0].sort((a, b) => a - b)
  return { low: base + feeLow, high: base + feeHigh, feeLow, feeHigh }
}
