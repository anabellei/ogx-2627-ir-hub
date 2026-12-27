import test from 'node:test'
import assert from 'node:assert/strict'
import * as I from '../lib/import.ts'
import { countryHref, parseProgram } from '../lib/programs.ts'
import { adminHref, sideOf } from '../lib/sides.ts'
import world from '../data/countries.json' with { type: 'json' }

const countries = world.map((c) => c.name)
const row = { name: 'Marketing Intern', country: 'Vietnam', deadline: '2027-03-01', start_date: '2027-04-01', end_date: '2027-09-01', link: 'https://aiesec.org/opportunity/global-talent/1' }

test('internship sheet: its own columns are found and read', () => {
  const tsv = 'Position\tCompany\tCountry\tField\tWork type\tSalary\tClosing date\tStart\tEnd\tJob description\tLink\nMarketing Intern\tABC Ltd\tViet Nam\tMarketing\tHybrid\tUSD 400 a month\t1 Mar 2027\t1 Apr 2027\t1 Sep 2027\tRun campaigns\thttps://aiesec.org/opportunity/global-talent/1'
  const g = I.readGrid(I.parseTsv(tsv), countries, 'gta')
  const { row: r } = I.readRow(g.body[0], g.fields, { countries, names: [] }, false)
  const [p] = I.planRows([r], [], countries, 'gta')
  assert.equal(p.kind, 'new', p.error)
  assert.deepEqual([p.value.name, p.value.host, p.value.country, p.value.field, p.value.work_type, p.value.salary, p.value.about, p.value.fee, p.value.deadline],
    ['Marketing Intern', 'ABC Ltd', 'Vietnam', 'Marketing', 'Partly remote', 'USD 400 a month', 'Run campaigns', 4000000, '2027-03-01'])
})
test('internship fee: filled in for on-site only, never guessed for remote or unknown', () => {
  assert.equal(parseProgram({ ...row, work_type: 'On-site' }, 'gta').value.fee, 4000000)
  assert.equal(parseProgram({ ...row, work_type: 'On-site', fee: '2500000' }, 'gta').value.fee, 2500000)
  assert.ok(parseProgram({ ...row, work_type: 'Remote' }, 'gta').error)
  assert.ok(parseProgram(row, 'gta').error)
  assert.ok(parseProgram({ ...row, work_type: 'On-site' }).error, 'volunteer projects still need a fee')
})
test('each program ignores the other one’s fields', () => {
  const gv = parseProgram({ ...row, fee: '3000000', sdg: 'SDG 4', field: 'IT', salary: 'x', work_type: 'Remote' }).value
  assert.deepEqual([gv.sdg, gv.field, gv.salary, gv.work_type], ['SDG 4', '', '', ''])
  assert.equal(parseProgram({ ...row, fee: '3000000', sdg: 'SDG 4' }, 'gta').value.sdg, '')
  assert.ok(!('sdg' in I.fieldsFor('gta')) && !('salary' in I.fieldsFor('gv')))
})
test('addresses and the Slot Finder’s mark', () => {
  assert.deepEqual([countryHref('South Korea'), countryHref('South Korea', 'gta')], ['/country/south-korea', '/gta/country/south-korea'])
  assert.deepEqual([adminHref('/admin', 'gv'), adminHref('/admin', 'gta', { done: 'saved' })], ['/admin', '/admin?p=gta&done=saved'])
  assert.deepEqual([I.handoffSide('{"v":1,"rows":[]}'), I.handoffSide('{"side":"gta","rows":[]}'), I.handoffSide('[]'), sideOf('x')], ['gv', 'gta', 'gv', 'gv'])
})
