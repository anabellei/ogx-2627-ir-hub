import 'server-only'
import { allCountries, allPrograms, entriesOf } from './content'

export async function programOptions() {
  const [programs, types, countries] = await Promise.all([allPrograms(), entriesOf('project'), allCountries()])
  const uniq = (a: string[]) => [...new Map(a.map((s) => [s.toLowerCase(), s])).values()].sort()
  return { countries: countries.map((c) => c.name), names: uniq([...types.map((t) => t.title), ...programs.map((p) => p.name)]) }
}
