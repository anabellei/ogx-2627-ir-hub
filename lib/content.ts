import 'server-only'
import { cache } from 'react'
import { q } from './db'
import { stateOf, todayJakarta, type Country, type Entry, type Price, type Program } from './programs'
import type { Side } from './sides'

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export const allPrograms = cache((side: Side) => q<Program>('select * from programs where product = $1 order by id', [side]))
export const allPrices = cache((side: Side) => q<Price>('select * from prices where product = $1 order by id', [side]))
export const allCountries = cache((side: Side) => q<Country>('select * from countries where product = $1 order by position, id', [side]))
export const entriesOf = (side: Side, ...sections: string[]) =>
  q<Entry>('select * from entries where section = any($1) and product = $2 order by position, id', [sections, side])

/** What visitors see: only countries whose tab is switched on, with each project's topic filled in. */
export const publicData = cache(async (side: Side) => {
  const [programs, countries, types] = await Promise.all([allPrograms(side), allCountries(side), entriesOf(side, 'project')])
  const today = todayJakarta()
  const info = new Map(types.map((e) => [key(e.title), e]))
  const tabs = countries.filter((c) => c.visible)
  const names = new Set(tabs.map((c) => c.name))
  const items: Program[] = programs.filter((p) => names.has(p.country)).map((p) => ({ ...p, about: p.about || (side === 'gv' && info.get(key(p.name))?.body) || '', sdg: p.sdg || (info.get(key(p.name))?.grp ?? '') }))
  const open = items.filter((p) => stateOf(p, today) === 'open')
  const openIn = (name: string) => open.filter((p) => p.country === name).length
  return { items, open, today, tabs: tabs.map((c) => ({ ...c, open: openIn(c.name) })) }
})
