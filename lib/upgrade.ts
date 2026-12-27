import type { Query } from './db'
import { ADMIN_FEE } from './programs'

const PHASES: Record<string, [string, string][]> = {
  'Before you go': [['standard_home', 'Exchange Participant Manager'], ['standard_home', 'Personal Goals Settings'], ['standard_home', 'Outgoing Preparation'], ['standard_home', 'Insurance'], ['standard_host', 'Expectation Settings'], ['standard_host', 'VISA and Work Permit']],
  'When you arrive': [['standard_host', 'Arrival Pickup'], ['standard_host', 'Accommodation'], ['standard_host', 'Incoming Preparation'], ['standard_host', 'First Day of Work']],
  'During your project': [['standard_home', 'Review Checkpoint'], ['standard_host', 'Alignment Spaces'], ['standard_host', 'Job Description'], ['standard_host', 'Working Hours'], ['standard_host', 'Duration'], ['standard_host', 'Opportunity Benefits'], ['standard_host', 'Review Checkpoint'], ['standard_host', 'EP Buddy']],
  'Going home': [['standard_host', 'Departure Support'], ['standard_home', 'Debrief with AIESEC']],
}
const FACTS = [['Since 1948', 'AIESEC has run youth programs'], ['100+ countries', 'have AIESEC members'], ['1,000,000+', 'young people have taken part']]

/** Runs once: gives every country in use its own tab, and sorts existing texts into phases. */
export async function upgradeContent(q: Query) {
  await q(`insert into countries (name, position)
    select name, row_number() over (order by name) from (select country as name from programs union select country from prices) c on conflict (product, name) do nothing`)
  for (const [phase, items] of Object.entries(PHASES)) for (const [section, title] of items) await q(`update entries set grp = $1 where section = $2 and title = $3 and grp = ''`, [phase, section, title])
  for (const [i, [title, body]] of FACTS.entries()) await q(`insert into entries (section, title, body, position) values ('fact', $1, $2, $3)`, [title, body, i])
}

/** Checked on 27 December 2026: low return fares from Jakarta, and visa fees for Indonesian passports. */
const COSTS: [country: string, flight: number, visa: number, note: string][] = [
  ['Vietnam', 4_000_000, 460_000, 'E-visa for up to 90 days (US$25). Visa-free only up to 14 days'],
  ['Malaysia', 2_000_000, 0, 'Visa-free up to 30 days'],
  ['Philippines', 4_300_000, 0, 'Visa-free up to 30 days'],
  ['Thailand', 3_800_000, 1_120_000, 'For projects over 30 days. Visa-free up to 30 days'],
  ['Taiwan', 3_800_000, 850_000, 'Visitor visa, single entry'],
  ['South Korea', 5_900_000, 920_000, 'Single entry, up to 90 days'],
  ['India', 8_000_000, 0, 'Free e-visa, apply online'],
  ['Sri Lanka', 7_700_000, 0, 'Free 30-day online permit (ETA)'],
  ['Egypt', 11_700_000, 550_000, 'Tourist visa, single entry'],
  ['Tunisia', 16_600_000, 0, 'Visa-free up to 90 days'],
  ['Turkey', 10_200_000, 0, 'Visa-free up to 30 days'],
]
/** Runs once: the December 2026 costs. Later edits in the admin are kept. */
export async function updateCosts(q: Query) {
  for (const [country, flight, visa, note] of COSTS) await q('update prices set flight = $2, visa = $3, visa_note = $4 where country = $1', [country, flight, visa, note])
  await q('update prices set insurance = 350000')
  await q(`delete from entries where section = 'fact' and title = '6 to 8 weeks'`)
  await q(`update entries set title = 'All numbers are estimates, checked in December 2026. Flight prices change every day' where section = 'price_note' and title like 'All numbers here are estimates%'`)
  await q(`insert into entries (section, title, position) values ('price_note', 'Ask us which visa fits your project before you book. Visa-free entry is often for tourism only', 90)`)
}

/** Runs once: saved volunteer fees were totals. Takes our administration fee out, so only the host's project fee is left. */
export async function splitFees(q: Query) {
  await q(`update programs set fee = fee - ${ADMIN_FEE} where product = 'gv' and fee >= ${ADMIN_FEE}`)
  await q(`update entries set title = 'The project fee doesn’t include the administration fee (Rp3.000.000). The totals here include both' where product = 'gv' and section = 'price_note' and title like 'Total fee already includes the administration fee%'`)
}
