import 'server-only'
import type { Side } from './sides'
import { allCountries, allPrograms, entriesOf } from './content'

export async function programOptions(side: Side) {
  const [programs, types, countries] = await Promise.all([allPrograms(side), entriesOf(side, 'project'), allCountries(side)])
  const uniq = (a: string[]) => [...new Map(a.map((s) => [s.toLowerCase(), s])).values()].sort()
  return { countries: countries.map((c) => c.name), fields: uniq([...(side === 'gta' ? types.map((t) => t.title) : []), ...programs.flatMap((p) => p.field || [])]), names: uniq([...(side === 'gv' ? types.map((t) => t.title) : []), ...programs.map((p) => p.name)]) }
}
