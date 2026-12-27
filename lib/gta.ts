import type { Query } from './db'

const TEXTS: [section: string, title: string, body?: string, grp?: string][] = [
  ['fact', '6 to 78 weeks', 'depending on the internship'], ['fact', '18 to 30', 'is the usual age to apply'], ['fact', '100+ countries', 'have AIESEC members'],
  ['about', 'What is Global Talent?', 'Global Talent is AIESEC’s international internship program. You work at a company or organization abroad, in a field like marketing, IT, engineering, finance or business.\n\nMany internships pay a salary or cover part of your living costs. The pay, length and requirements are different for each one, so always read its page on aiesec.org.'],
  ['benefit', 'Work experience abroad'], ['benefit', 'International network'], ['benefit', 'Self-development'], ['benefit', 'Mentor'], ['benefit', 'Salary or living support', 'depends on the internship'],
  ['project', 'Marketing', 'Campaigns, social media, content and market research'], ['project', 'Business Administration', 'Operations, HR, events and project coordination'],
  ['project', 'Information Technology', 'Websites, apps, data and IT support'], ['project', 'Engineering', 'Design, production and technical projects'],
  ['project', 'Finance', 'Accounting, reporting and analysis'], ['project', 'Business Development', 'Sales, partnerships and new markets'],
  ['price_note', 'On-site and partly remote internships have a Rp4.000.000 administration fee'], ['price_note', 'Remote internships cost Rp2.500.000 (short) or Rp3.000.000 (medium), without a flight or visa'],
  ['price_note', 'Your salary isn’t counted in these totals'], ['price_note', 'Flight prices are estimates and change every day'], ['price_note', 'Working abroad usually needs a different visa from tourism. Ask us which one fits your internship before you book'],
]
/** Volunteer standards that read differently for an internship. */
const REWORD: Record<string, string> = {
  'Expectation Settings': 'It’s a real job, so follow the company’s hours and rules. English may not be everyone’s first language.',
  'VISA and Work Permit': 'The partner tells you how to apply for the right visa, but you apply yourself. You’re welcome to do your own research too.',
  Accommodation: 'Depends on the internship. Check the opportunity link to see if it’s provided.',
  'Incoming Preparation': 'A welcome session from the partner abroad.',
  'First Day of Work': 'You’re guided to your workplace on the first day.',
}

/** Runs once: fills the Global Talent side with starting texts. No projects or country tabs, because those come from the admin. */
export async function seedTalent(q: Query) {
  for (const [i, [section, title, body = '', grp = '']] of TEXTS.entries()) await q(`insert into entries (product, section, title, body, grp, position) values ('gta', $1, $2, $3, $4, $5)`, [section, title, body, grp, i])
  await q(`insert into entries (product, section, title, body, grp, url, date, position)
    select 'gta', section, title, regexp_replace(body, 'volunteering', 'internship', 'gi'), grp, url, date, position + 50 from entries
    where product = 'gv' and (section in ('standard_intro', 'standard_home', 'standard_host') or (section = 'about' and title in ('What is AIESEC?', 'AIESEC in BINUS')) or (section = 'link' and title ilike '%instagram%'))`)
  for (const [title, body] of Object.entries(REWORD)) await q(`update entries set body = $1 where product = 'gta' and section = 'standard_host' and title = $2`, [body, title])
  await q(`insert into entries (product, section, title, grp, url, position) values ('gta', 'link', 'Internship Application', 'Registration', 'https://aiesec.org/search?programmes=8', 0)`)
  // Flights and insurance cost the same. A country's costs show once it has a tab on this side.
  await q(`insert into prices (product, country, visa, flight, insurance, admin_fee, visa_note) select 'gta', country, null, flight, insurance, 4000000, 'Depends on the internship, ask us' from prices where product = 'gv'`)
}
