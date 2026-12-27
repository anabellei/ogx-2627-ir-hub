// Reads rows copied from Google Sheets or Excel, or handed over by the YOP Slot Finder. Shared by browser and server.
import { ADMIN_FEE, goalOf, parseProgram, WORK_TYPES, type Program, type ProgramInput } from './programs.ts'
import { sideOf, type Side } from './sides.ts'

export type Cell = { text: string; link?: string }
export type Row = Record<string, string>
export const FIELDS: Record<string, string> = {
  name: 'Project name', country: 'Country', host: 'Host city or LC', deadline: 'Deadline', start_date: 'Start date', end_date: 'End date', weeks: 'Weeks',
  fee: 'Project fee', admin_fee: 'Administration fee', link: 'Project link', details_url: 'Details or booklet link', accommodation: 'Accommodation',
  transportation: 'Transport', meals: 'Meals', status: 'Status', requirement: 'Requirement', sdg: 'SDG',
  field: 'Field', work_type: 'On-site or remote', salary: 'Salary', about: 'Short description',
}
const ONLY: Record<string, Side> = { sdg: 'gv', field: 'gta', work_type: 'gta', salary: 'gta' }
const TALENT: Record<string, string> = { name: 'Internship title', host: 'Company or city', fee: 'Program fee', link: 'Internship link' }
/** The columns one program uses, with its own words for them. */
export const fieldsFor = (side: Side): Record<string, string> =>
  Object.fromEntries(Object.entries(FIELDS).filter(([k]) => (ONLY[k] ?? side) === side).map(([k, l]) => [k, (side === 'gta' && TALENT[k]) || l]))
export const NEEDED = ['name', 'country', 'deadline', 'fee', 'link']
export const MAX_ROWS = 1000

const GUESS: [string, RegExp][] = [
  ['salary', /salary|gaji|allowance|stipend/], ['work_type', /work (type|mode|place)|workplace|remote|on ?site/], ['field', /\bfield|bidang|function|department/], ['about', /description|job ?desc/],
  ['details_url', /detail|booklet/], ['link', /link|url|yop/], ['admin_fee', /admin/], ['fee', /fee|price|biaya|cost/],
  ['deadline', /deadline|closing|close|apply by|batas/], ['weeks', /duration|weeks|durasi/], ['start_date', /\bstart|mulai|begin/], ['end_date', /\bend|finish|selesai/],
  ['accommodation', /accom|room|housing/], ['transportation', /transport/], ['meals', /meal|food|makan/], ['status', /status/],
  ['requirement', /require|gender/], ['sdg', /sdg|goal|topic/], ['country', /country|negara/], ['host', /host|\blc\b|city|entity|company|perusahaan/], ['name', /project|title|name|nama|internship|position|posisi|role/],
]
const plain = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/ +/g, ' ').trim()
export function guessFields(header: Cell[], side: Side = 'gv'): string[] {
  const mine = fieldsFor(side)
  const used = new Set<string>()
  return header.map((c) => {
    const t = plain(c.text)
    const f = t && t.length < 40 && !/^(opp )?(code|no)$/.test(t) ? GUESS.find(([k, r]) => k in mine && !used.has(k) && r.test(t))?.[0] : ''
    if (f) used.add(f)
    return f ?? ''
  })
}

/** Tab-separated text, including quoted cells with line breaks. */
export function parseTsv(text: string): Cell[][] {
  const rows: Cell[][] = [[]]
  let cell = '', quoted = false
  const end = () => { rows.at(-1)!.push({ text: cell.trim() }); cell = '' }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) { if (ch !== '"') cell += ch; else if (text[i + 1] === '"') { cell += '"'; i++ } else quoted = false }
    else if (ch === '"' && cell === '') quoted = true
    else if (ch === '\t') end()
    else if (ch === '\n') { end(); rows.push([]) }
    else if (ch !== '\r') cell += ch
  }
  end()
  return rows.filter((r) => r.some((c) => c.text))
}

const ORDER = ['country', 'host', 'name', 'details_url', 'fee', 'link', 'deadline', 'start_date', 'end_date', 'accommodation', 'transportation', 'meals', 'status']
/** Finds the header row. Without one, assumes the usual sheet order, starting at the column that holds countries. */
export function readGrid(grid: Cell[][], countries: string[], side: Side = 'gv'): { fields: string[]; header: Cell[]; body: Cell[][]; guessed: boolean } {
  const width = Math.max(0, ...grid.map((r) => r.length))
  const at = grid.slice(0, 12).findIndex((r) => guessFields(r, side).filter(Boolean).length >= 3)
  if (at >= 0) {
    const header = Array.from({ length: width }, (_, i) => grid[at][i] ?? { text: '' })
    const same = (r: Cell[]) => r.map((c) => c.text).join() === grid[at].map((c) => c.text).join()
    return { header, fields: guessFields(header, side), body: grid.slice(at + 1).filter((r) => !same(r)), guessed: true }
  }
  let best = -1, most = 0
  for (let i = 0; i < width; i++) { const n = grid.filter((r) => findCountry(r[i]?.text ?? '', countries)).length; if (n > most) [best, most] = [i, n] }
  const fields = Array.from({ length: width }, (_, i) => (side === 'gv' && best >= 0 && width - best >= 9 ? ORDER[i - best] ?? '' : i === best ? 'country' : ''))
  return { header: Array.from({ length: width }, (_, i) => ({ text: `Column ${i + 1}` })), fields, body: grid, guessed: false }
}

const letters = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const ALIAS: Record<string, string> = { czech: 'Czech Republic', czechia: 'Czech Republic', turkiye: 'Turkey', korea: 'South Korea', southkorea: 'South Korea', republicofkorea: 'South Korea', koreasouth: 'South Korea', vietnam: 'Vietnam', usa: 'United States', uk: 'United Kingdom', uae: 'United Arab Emirates', thephilippines: 'Philippines', mainlandofchina: 'China', mainlandchina: 'China', chinamainland: 'China', hongkongsar: 'Hong Kong' }
export function findCountry(text: string, countries: string[]) {
  const k = letters(text)
  return k ? countries.find((c) => letters(c) === k) ?? countries.find((c) => c === ALIAS[k]) ?? '' : ''
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const LOCAL: Record<string, string> = { mei: 'may', agu: 'aug', ags: 'aug', okt: 'oct', des: 'dec' }
/** True when numbers like 12/31/2026 show that the month comes first. */
export const monthFirst = (texts: string[]) => {
  const pairs = texts.map((t) => t.match(/^\s*(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}/)).filter((m) => m != null)
  return pairs.some((m) => +m[2] > 12) && !pairs.some((m) => +m[1] > 12)
}
/** Returns YYYY-MM-DD, or '' when it isn't a full date. */
export function readDate(text: string, us = false): string {
  const s = text.trim().toLowerCase()
  if (/^\d{5}(\.\d+)?$/.test(s) && +s > 40000 && +s < 60000) return new Date((Math.floor(+s) - 25569) * 86400000).toISOString().slice(0, 10)
  const n = (s.match(/\d+/g) ?? []).map(Number)
  const word = (s.match(/[a-z]{3,}/g) ?? []).map((w) => w.slice(0, 3)).map((w) => LOCAL[w] ?? w).find((w) => MONTHS.includes(w))
  let y, m, d
  if (/^\d{4}\D/.test(s) && word) { m = MONTHS.indexOf(word) + 1; [y, d] = n }
  else if (/^\d{4}\D/.test(s)) [y, m, d] = n
  else if (word) { m = MONTHS.indexOf(word) + 1; [d, y] = n }
  else if (us) [m, d, y] = n
  else [d, m, y] = n
  if (!y || !m || !d) return ''
  if (y < 100) y += 2000
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const t = Date.parse(iso + 'T00:00:00Z')
  return y >= 2000 && y < 2100 && !isNaN(t) && new Date(t).toISOString().startsWith(iso) ? iso : ''
}

/** Rp4.661.664 / 4,661,664.40 / 4336048.91 / 3 juta, as whole rupiah. */
export function readRp(text: string): string {
  const s = text.toLowerCase().replace(/rp\.?|idr|\s/g, '').replace(/,-$/, '')
  const short = s.match(/^(\d+(?:[.,]\d+)?)(jt|juta|million|mio)$/)
  if (short) return String(Math.round(+short[1].replace(',', '.') * 1e6))
  const grouped = s.match(/^(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*)(?:[.,]\d{1,2})?$/)
  const n = grouped ? +grouped[1].replace(/[.,]/g, '') : /^\d+([.,]\d+)?$/.test(s) ? Math.round(+s.replace(',', '.')) : NaN
  return n === 0 || n >= 10_000 ? String(n) : ''
}

const YES = /^(true|yes|y|ya|✓|✔|☑|included|provided|covered|available|1)\b|^[✓✔☑]/i
export function readUrl(c: Cell): string {
  const raw = c.link ?? c.text.match(/https?:\/\/\S+/)?.[0] ?? (/^(www\.)?aiesec\.org\//.test(c.text) ? `https://${c.text}` : '')
  try {
    const u = new URL(raw)
    if (u.hostname.endsWith('google.com') && u.pathname === '/url') return u.searchParams.get('q') ?? raw
    return /^https?:$/.test(u.protocol) ? raw : ''
  } catch { return '' }
}

export type Known = { countries: string[]; names: string[] }
/** Turns one pasted line into form fields. Only fields that were filled in are returned. Null for lines that aren't projects. */
export function readRow(cells: Cell[], fields: string[], known: Known, us: boolean): { row: Row; notes: string[] } | null {
  const row: Row = {}, notes: string[] = []
  fields.forEach((f, i) => {
    const c = cells[i], t = c?.text.trim() ?? ''
    if (!f || !c || (!t && !c.link) || (/^[-–—]+$/.test(t) && !c.link)) return
    if (f === 'name') {
      const weeks = t.match(/(\d+)\s*weeks?/i), only = t.match(/\b(fe)?males?\s+only/i)
      const name = t.replace(/[[({]\s*\d+\s*weeks?\s*[\])}]/i, '').replace(/[[({]?\s*\b(fe)?males?\s+only\s*[\])}]?/i, '').replace(/\s+/g, ' ').trim()
      row.name = known.names.find((n) => letters(n) === letters(name)) ?? name
      if (weeks) row.weeks ??= weeks[1]
      if (only) row.requirement ??= only[1] ? 'Females only' : 'Males only'
    } else if (f === 'country') {
      row.country = findCountry(t, known.countries)
      if (!row.country) notes.push(`Country “${t}” isn’t recognized`)
    } else if (f === 'deadline' || f === 'start_date' || f === 'end_date') {
      row[f] = readDate(t, us)
      if (!row[f]) notes.push(`${FIELDS[f]} “${t}” isn’t a full date`)
    } else if (f === 'fee' || f === 'admin_fee') {
      row[f] = readRp(t)
      if (!row[f]) notes.push(`${FIELDS[f]} “${t}” isn’t an amount in rupiah`)
    } else if (f === 'link' || f === 'details_url') row[f] = readUrl(c)
    else if (f === 'weeks') row.weeks = t.match(/\d+/)?.[0] ?? row.weeks ?? ''
    else if (f === 'accommodation' || f === 'transportation') row[f] = YES.test(t) ? 'on' : 'off'
    else if (f === 'meals') { const n = t.match(/[123]/)?.[0]; row.meals = n ? `Covered (${n}x/day)` : YES.test(t) ? 'Covered (1x/day)' : 'Not Included' }
    else if (f === 'status') row.status = /clos|full|tutup|penuh|not avail/i.test(t) ? 'Closed' : 'Slot Available'
    else if (f === 'work_type') row.work_type = /partly|hybrid/i.test(t) ? WORK_TYPES[1] : /remote|online|wfh/i.test(t) ? WORK_TYPES[2] : /on.?site|physical|office|person/i.test(t) ? WORK_TYPES[0] : ''
    else if (f === 'sdg') row.sdg = goalOf(t) ? `SDG ${goalOf(t)!.n}` : ''
    else row[f] = t
  })
  for (const k of Object.keys(row)) if (!row[k]) delete row[k]
  if (/go to yop/i.test(row.name ?? '') || (!row.name && !row.link) || (row.name && Object.keys(row).length === 1)) return null
  return { row, notes }
}

/** Sheets often list the project fee and our administration fee as one amount. True when that looks to be the case. */
export const looksTotal = (rows: Row[]) => {
  const fees = rows.filter((r) => r.fee).map((r) => +r.fee)
  return fees.length > 0 && fees.every((n) => n >= ADMIN_FEE) && !rows.some((r) => r.admin_fee)
}
export const withoutAdmin = (row: Row): Row => (row.fee && +row.fee >= ADMIN_FEE ? { ...row, fee: String(+row.fee - ADMIN_FEE) } : row)

const idOf = (link: string) => link.match(/opportunity\/[^/]+\/(\d+)/)?.[1] ?? link.replace(/[?#].*|\/$/g, '')
const keyOf = (p: { link: string; start_date: string | null; end_date: string | null }) => [idOf(p.link), p.start_date, p.end_date].join('|')
const COLS = ['country', 'host', 'name', 'weeks', 'requirement', 'details_url', 'fee', 'link', 'deadline', 'start_date', 'end_date', 'accommodation', 'transportation', 'meals', 'status', 'sdg', 'field', 'work_type', 'salary', 'about'] as const
export type Plan = { kind: 'new' | 'update' | 'same' | 'repeat' | 'error'; id?: number; value?: ProgramInput; error?: string; changes?: string[]; twin?: boolean }
/** Decides what saving would do to each row. Same link and same dates means it's the same project. */
export function planRows(rows: Row[], existing: Program[], countries: string[], side: Side = 'gv'): Plan[] {
  const at = new Map<string, Program[]>()
  for (const p of existing) at.set(keyOf(p), [...(at.get(keyOf(p)) ?? []), p])
  const links = new Set(existing.map((p) => idOf(p.link)))
  const seen = new Set<string>()
  return rows.map((row) => {
    // A volunteer project with only our administration fee has a project fee of 0. For internships that fee is the program fee.
    const r = parseProgram({ ...row, fee: row.fee || (row.admin_fee && (side === 'gv' ? '0' : row.admin_fee)) || '' }, side)
    if ('error' in r) return { kind: 'error', error: r.error }
    if (!countries.includes(r.value.country)) return { kind: 'error', error: 'Pick a country.' }
    const all = JSON.stringify(COLS.map((c) => r.value[c]))
    if (seen.has(all)) return { kind: 'repeat' }
    seen.add(all)
    const group = at.get(keyOf(r.value)) ?? []
    // Several rows can share a link and dates: take the closest match first, and use each one once.
    const old = group.find((p) => p.deadline === r.value.deadline && p.fee === r.value.fee) ?? group.find((p) => p.deadline === r.value.deadline) ?? group[0]
    if (!old) return { kind: 'new', value: r.value, ...(links.has(idOf(r.value.link)) && { twin: true }) }
    group.splice(group.indexOf(old), 1)
    const value = Object.fromEntries(COLS.map((c) => [c, row[c] ? r.value[c] : old[c]])) as ProgramInput
    const changes = COLS.filter((c) => value[c] !== old[c])
    return changes.length ? { kind: 'update', id: old.id, value, changes: changes.map((c) => FIELDS[c].toLowerCase()) } : { kind: 'same', id: old.id }
  })
}

/** Projects sent by the Slot Finder: a JSON list of objects that use our field names. */
export function readHandoff(json: string): Cell[][] {
  const data = JSON.parse(json)
  const rows = Array.isArray(data) ? data : data?.rows
  if (!Array.isArray(rows)) return []
  const keys = Object.keys(FIELDS)
  return [keys.map((text) => ({ text })), ...rows.slice(0, MAX_ROWS).map((r) => keys.map((k) => ({ text: r && ['string', 'number', 'boolean'].includes(typeof r[k]) ? String(r[k]).slice(0, 2000) : '' })))]
}
/** Which program the sent projects belong to. Without a mark it's Global Volunteer. */
export const handoffSide = (json: string): Side => sideOf(JSON.parse(json)?.side)
