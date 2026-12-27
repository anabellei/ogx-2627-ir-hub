import test from 'node:test'
import assert from 'node:assert/strict'
import * as I from '../lib/import.ts'
import { inRange } from '../lib/programs.ts'
import world from '../data/countries.json' with { type: 'json' }
const known = { countries: world.map((c) => c.name), names: ['Global Classroom', 'Skill Up!'] }
const HEAD = 'OPP Code\tCountry\tHost LC\tProject Name\tProject Details\tProject Fee\tProject Link\tDeadline Application\tStart of Realization\tEnd of Realization\tAccomodation\tTransportation\tMeals\tStatus'
const LINE = '#001\tCzech\tBaku\tglobal classroom [4 Weeks] Females only\t-\t4336048.91\tHere\t30 Nov, 2026\t1 Dec, 2026\t29 Dec, 2026\tTRUE\tFALSE\tCovered (3x/day)\tSlot Available'
const LINK = 'https://aiesec.org/opportunity/global-volunteer/1335932'
const go = (text, link = LINK) => {
  const g = I.readGrid(I.parseTsv(text), known.countries)
  for (const r of g.body) if (link && r[6]) r[6].link = link
  return g.body.map((r) => I.readRow(r, g.fields, known, false)).filter(Boolean)
}
const EXPECT = { country: 'Czech Republic', host: 'Baku', name: 'Global Classroom', weeks: '4', requirement: 'Females only', fee: '4336049', link: LINK, deadline: '2026-11-30', start_date: '2026-12-01', end_date: '2026-12-29', accommodation: 'on', transportation: 'off', meals: 'Covered (3x/day)', status: 'Slot Available' }

test('reads the usual sheet, with or without its title and header rows', () => {
  assert.deepEqual(go(`Available Project List\n${HEAD}\n${LINE}\n\t\t\t\n${HEAD}`).map((r) => r.row), [EXPECT])
  assert.deepEqual(go(LINE).map((r) => r.row), [EXPECT])
})
test('reads the Slot Finder’s Excel columns', () => {
  assert.deepEqual(I.guessFields('No.|Country|Host LC|Project name|SDG|Admin fee|Application deadline|Start RE|End RE|Link'.split('|').map((text) => ({ text }))),
    ['', 'country', 'host', 'name', 'sdg', 'admin_fee', 'deadline', 'start_date', 'end_date', 'link'])
})
test('dates in many styles', () => {
  for (const s of ['2026-12-31', '31/12/2026', '31-12-26', '31 Dec 2026', '31 Desember 2026', 'Dec 31, 2026', 'Thu, 31 December 2026', '46387', '2026/12/31']) assert.equal(I.readDate(s), '2026-12-31', s)
  assert.equal(I.readDate('8 Febuary 2027'), '2027-02-08')
  assert.equal(I.readDate('12/31/2026', true), '2026-12-31')
  for (const s of ['', 'TBC', '31 Dec', '31/02/2027', '2026']) assert.equal(I.readDate(s), '', s)
  assert.ok(I.monthFirst(['1/2/2027', '12/31/2026']))
  assert.ok(!I.monthFirst(['1/2/2027', '31/12/2026']))
})
test('rupiah in many styles', () => {
  for (const s of ['4661664', 'Rp4.661.664', 'Rp 4,661,664', '4.661.664,00', '4,661,664.40', '4661664.4', 'IDR 4661664']) assert.equal(I.readRp(s), '4661664', s)
  assert.equal(I.readRp('4,5 juta'), '4500000')
  assert.equal(I.readRp('0'), '0')
  for (const s of ['', 'free?', '4.5', '$300']) assert.equal(I.readRp(s), '', s)
})
test('links: hidden, plain, Google redirect, unsafe', () => {
  assert.equal(I.readUrl({ text: 'Here', link: LINK }), LINK)
  assert.equal(I.readUrl({ text: LINK }), LINK)
  assert.equal(I.readUrl({ text: 'x', link: `https://www.google.com/url?q=${encodeURIComponent(LINK)}&sa=D` }), LINK)
  assert.equal(I.readUrl({ text: 'x', link: 'javascript:alert(1)' }), '')
})
test('plan: new, unchanged, updated, repeated, broken', () => {
  const plan = (rows, old = []) => I.planRows(rows, old, known.countries)
  const [made] = plan([EXPECT])
  assert.equal(made.kind, 'new')
  const old = [{ id: 7, ...made.value }]
  assert.deepEqual(plan([EXPECT], old), [{ kind: 'same', id: 7 }])
  const [up] = plan([{ ...EXPECT, deadline: '2026-11-28' }], old)
  assert.deepEqual([up.kind, up.id, up.changes], ['update', 7, ['deadline']])
  assert.deepEqual(plan([EXPECT, EXPECT]).map((p) => p.kind), ['new', 'repeat'])
  assert.equal(plan([{ ...EXPECT, link: '' }])[0].kind, 'error')
  assert.equal(plan([{ ...EXPECT, start_date: '2027-01-01', end_date: '2027-02-01' }], old)[0].twin, true)
  assert.equal(made.twin, undefined)
})
test('missing columns never erase what is already saved, and an admin fee never replaces a real fee', () => {
  const [made] = I.planRows([EXPECT], [], known.countries)
  const { name, country, link, deadline, start_date, end_date } = EXPECT
  assert.deepEqual(I.planRows([{ name, country, link, deadline, start_date, end_date, admin_fee: '3000000' }], [{ id: 7, ...made.value }], known.countries), [{ kind: 'same', id: 7 }])
})
test('handoff keeps only known, simple fields', () => {
  const g = I.readHandoff(JSON.stringify({ v: 1, rows: [{ name: 'A', country: 'Egypt', evil: 'x', fee: { a: 1 }, sdg: 4 }] }))
  const r = I.readRow(g[1], Object.keys(I.FIELDS), known, false)
  assert.deepEqual(r.row, { name: 'A', country: 'Egypt', sdg: 'SDG 4' })
})
test('date range needs both the start and the end inside', () => {
  const p = { start_date: '2027-07-01', end_date: '2027-09-01' }
  assert.ok(inRange(p, '2027-07-01', '2027-09-01'))
  assert.ok(!inRange(p, '2027-07-02', '2027-09-01'))
  assert.ok(!inRange(p, '2027-07-01', '2027-08-31'))
  assert.ok(inRange(p, '', '') && inRange(p, '2027-01-01', ''))
  assert.ok(!inRange({ start_date: null, end_date: null }, '2027-01-01', ''))
})
test('project fee is the host’s part only: 0 with just our administration fee, and totals in sheets are split', () => {
  const { fee, ...rest } = EXPECT
  const feeOf = (more) => I.planRows([{ ...rest, ...more }], [], known.countries)[0].value?.fee
  assert.deepEqual([feeOf({ fee: '1700000', admin_fee: '3000000' }), feeOf({ fee: '0', admin_fee: '3000000' }), feeOf({ admin_fee: '3000000' }), feeOf({})], [1700000, 0, 0, undefined])
  assert.deepEqual(['4336049', '3000000', '1700000'].map((f) => I.withoutAdmin({ fee: f }).fee), ['1336049', '0', '1700000'])
  assert.deepEqual([[{ fee: '3000000' }, { fee: '4336049' }], [{ fee: '3000000' }, { fee: '1700000' }], [{ fee: '3500000', admin_fee: '3000000' }], [{}]].map(I.looksTotal), [true, false, false, false])
  const g = I.readHandoff(JSON.stringify({ rows: [{ name: 'A', country: 'Egypt', fee: 0, admin_fee: 3000000 }] }))
  assert.equal(I.readRow(g[1], Object.keys(I.FIELDS), known, false).row.fee, '0')
})
