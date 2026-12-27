// The two programs on this site. Each has its own projects, countries, prices and texts; the design and the admin are shared.
export type Side = 'gv' | 'gta'
export const SIDES = {
  gv: { base: '', short: 'GV', name: 'Global Volunteer', kind: 'Volunteer', one: 'project', many: 'projects', One: 'Project', fee: 'Project fee', search: 'https://aiesec.org/search?programmes=7', slug: 'global-volunteer' },
  gta: { base: '/gta', short: 'GTa', name: 'Global Talent', kind: 'Internship', one: 'internship', many: 'internships', One: 'Internship', fee: 'Program fee', search: 'https://aiesec.org/search?programmes=8', slug: 'global-talent' },
} as const
export const SIDE_KEYS = ['gv', 'gta'] as const
export const sideOf = (v: unknown): Side => (v === 'gta' ? 'gta' : 'gv')

/** Admin pages carry the program in the address (?p=gta), so two open tabs never mix them up. */
export const adminHref = (path: string, side: Side, more: Record<string, string> = {}) => {
  const p = new URLSearchParams({ ...(side === 'gta' && { p: 'gta' }), ...more })
  return p.size ? `${path}?${p}` : path
}
