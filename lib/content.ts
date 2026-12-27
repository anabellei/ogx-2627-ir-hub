import 'server-only'
import { cache } from 'react'
import { q } from './db'
import { stateOf, todayJakarta, type Country, type Entry, type Price, type Program } from './programs'

export type Item = Program & { about: string }
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export const allPrograms = cache(() => q<Program>('select * from programs order by id'))
export const allPrices = cache(() => q<Price>('select * from prices order by id'))
export const allCountries = cache(() => q<Country>('select * from countries order by position, id'))
export const entriesOf = (...sections: string[]) =>
  q<Entry>('select * from entries where section = any($1) order by position, id', [sections])

/** What visitors see: only countries whose tab is switched on, with each project's topic filled in. */
export const publicData = cache(async () => {
  const [programs, countries, types] = await Promise.all([allPrograms(), allCountries(), entriesOf('project')])
  const today = todayJakarta()
  const info = new Map(types.map((e) => [key(e.title), e]))
  const tabs = countries.filter((c) => c.visible)
  const names = new Set(tabs.map((c) => c.name))
  const items: Item[] = programs.filter((p) => names.has(p.country)).map((p) => ({ ...p, about: info.get(key(p.name))?.body ?? '', sdg: p.sdg || (info.get(key(p.name))?.grp ?? '') }))
  const open = items.filter((p) => stateOf(p, today) === 'open')
  const openIn = (name: string) => open.filter((p) => p.country === name).length
  return { items, open, today, tabs: tabs.map((c) => ({ ...c, open: openIn(c.name) })) }
})
