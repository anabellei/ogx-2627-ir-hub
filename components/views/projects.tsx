import { ProjectTable } from '@/components/project-table'
import { publicData } from '@/lib/content'
import { SIDES, type Side } from '@/lib/sides'

export async function Projects({ side, q }: { side: Side; q?: string | string[] }) {
  const { items, today } = await publicData(side)
  const s = SIDES[side]
  const query = typeof q === 'string' ? q : ''
  return (
    <div className="wrap">
      <header className="head"><div><h1>All {s.many}</h1><p>Press {side === 'gta' ? 'an internship' : 'a project'}’s name to read more. Press a column title to sort.</p></div></header>
      <ProjectTable side={side} key={query} query={query} showCountry programs={items} today={today} />
    </div>
  )
}
