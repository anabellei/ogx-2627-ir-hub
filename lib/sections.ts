import type { Side } from './sides'

type Section = { label: string; page: string; title: string; body?: string; grp?: string; url?: boolean; date?: boolean }
/** Which fields each kind of page content has in the admin. */
export const SECTIONS: Record<string, Section> = {
  faq: { label: 'FAQ', page: '/links', title: 'Question', body: 'Answer' },
  link: { label: 'Links', page: '/links', title: 'Name', grp: 'Group', url: true },
  timeline: { label: 'Key dates', page: '/timeline', title: 'Name', body: 'Note', date: true },
  fact: { label: 'Quick facts', page: '/about', title: 'Big number or word', body: 'What it means' },
  about: { label: 'About texts', page: '/about', title: 'Heading', body: 'Text' },
  benefit: { label: 'Benefits', page: '/about', title: 'Benefit', body: 'Note' },
  project: { label: 'Project types', page: '/about', title: 'Project', body: 'Description', grp: 'Goal, for example SDG 4' },
  partner: { label: 'Partner countries', page: '/about', title: 'Country', grp: 'Region' },
  standard_intro: { label: 'Standards intro', page: '/standards', title: 'Heading', body: 'Text' },
  standard_home: { label: 'Standards, BINUS', page: '/standards', title: 'Standard', body: 'Description', grp: 'Phase' },
  standard_host: { label: 'Standards, partners', page: '/standards', title: 'Standard', body: 'Description', grp: 'Phase' },
  price_note: { label: 'Price notes', page: '/prices', title: 'Note' },
}
export const sectionOf = (k: string, side: Side): Section =>
  side === 'gta' && k === 'project' ? { label: 'Internship fields', page: '/about', title: 'Field', body: 'What you could do' } : SECTIONS[k]
