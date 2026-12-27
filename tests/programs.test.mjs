import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../lib/programs.ts'
import { hashPassword, verifyPassword } from '../lib/password.ts'
import seed from '../data/seed.json' with { type: 'json' }

const base = { id: 1, country: 'Taiwan', name: 'X', weeks: 6, fee: 100, deadline: '2026-12-27', start_date: null, end_date: null, status: 'Slot Available', details_url: null }
const form = { country: 'India', name: 'Skill Up!', fee: 'Rp4.500.000', link: 'https://aiesec.org/x', deadline: '2027-01-01' }

test('a program is open on its deadline day and expired the day after', () => {
  assert.equal(P.stateOf(base, '2026-12-27'), 'open')
  assert.equal(P.stateOf(base, '2026-12-28'), 'expired')
  assert.equal(P.stateOf({ ...base, status: 'Closed' }, '2026-12-27'), 'closed')
})
test('today follows Jakarta time', () => {
  assert.equal(P.todayJakarta(new Date('2026-12-27T16:59:00Z')), '2026-12-27')
  assert.equal(P.todayJakarta(new Date('2026-12-27T17:00:00Z')), '2026-12-28')
})
test('every sort keeps open programs ahead of expired ones', () => {
  const list = [{ ...base, id: 1, deadline: '2026-01-01', fee: 1 }, { ...base, id: 2, fee: 300 }, { ...base, id: 3, fee: 200 }]
  for (const by of Object.keys(P.COLUMNS)) for (const down of [true, false]) assert.equal(P.sortPrograms(list, { by, down }, '2026-12-27').at(-1).id, 1, by)
  assert.deepEqual(P.sortPrograms(list, { by: 'fee', down: false }, '2026-12-27').map((p) => p.id), [3, 2, 1])
  assert.deepEqual(P.sortPrograms(list, { by: 'fee', down: true }, '2026-12-27').map((p) => p.id), [2, 3, 1])
})
test('rupiah parsing and formatting', () => {
  assert.equal(P.fmtRp(4661664), 'Rp4.661.664')
  assert.equal(P.cleanRp('Rp4.500.000'), 4500000)
  assert.equal(P.cleanRp('0'), 0)
  for (const bad of ['', '-5', '4.5', 'abc', '99999999999']) assert.equal(P.cleanRp(bad), null, bad)
})
test('program form validation', () => {
  assert.equal(P.parseProgram(form).value.fee, 4500000)
  assert.ok(P.parseProgram({ ...form, link: 'javascript:alert(1)' }).error)
  assert.ok(P.parseProgram({ ...form, details_url: 'nope' }).error)
  assert.ok(P.parseProgram({ ...form, deadline: '2027-02-31' }).error)
  assert.ok(P.parseProgram({ ...form, start_date: '2027-02-02', end_date: '2027-02-01' }).error)
  assert.ok(P.parseProgram({ ...form, country: ' ' }).error)
})
test('price totals match the sheet', () => {
  const t = (c) => { const { low, high } = P.priceTotals({ admin_fee: 3000000, ...seed.prices.find((p) => p.country === c) }); return { low, high } }
  assert.deepEqual(t('Vietnam'), { low: 7400000, high: 8700000 })
  assert.deepEqual(t('Sri Lanka'), { low: 10156870, high: 13656870 })
  assert.deepEqual(t('India'), { low: 10900000, high: 12500000 })
})
test('fee ranges put the minimum first, and kurs is rounded', () => {
  const { feeLow, feeHigh } = P.priceTotals({ admin_fee: 0, fee_low: 3000000, fee_high: 0 })
  assert.deepEqual([feeLow, feeHigh], [0, 3000000])
  assert.equal(P.fmtShortRange(6900000, 9200000), 'Rp6.9 to 9.2 million')
  assert.equal(P.fmtShortRange(6900000, 6900000), 'Rp6.9 million')
  assert.equal(P.kurs('USD', 18400), '1 USD is about Rp18.000')
  assert.equal(P.kurs('VND', 0.71), '1,000 VND is about Rp710')
})
test('country links and goals', () => {
  assert.equal(P.countryHref('Czech Republic'), '/country/czech-republic')
  assert.equal(P.goalOf('SDG 14').name, 'Life Below Water')
  assert.equal(P.goalOf(''), null)
  assert.equal(P.fmtShort(7400000), 'Rp7.4 million')
})
test('passwords', async () => {
  const h = await hashPassword('correct horse')
  assert.ok(await verifyPassword('correct horse', h))
  assert.ok(!(await verifyPassword('wrong horse', h)))
})
