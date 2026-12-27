import Link from 'next/link'
import { Icon } from '@/components/icons'
import { ProjectTable } from '@/components/project-table'
import { WorldMap } from '@/components/world-map'
import { publicData } from '@/lib/content'
import { sortPrograms } from '@/lib/programs'
import { SIDES, type Side } from '@/lib/sides'

const STEPS = (side: Side) => [
  ['globe', 'Pick a country', 'Tap it on the map, or use the menu.', '/projects', `See all ${SIDES[side].many}`],
  ['wallet', 'Check the cost', 'Flight, insurance and fees, added up.', '/prices', 'Compare costs'],
  ['send', 'Apply on aiesec.org', `Press Apply on the ${SIDES[side].one} you like.`, '/timeline', 'See deadlines'],
  ['gift', 'Get ready to go', 'We help you before, during and after.', '/standards', 'See what you get'],
]

export async function Start({ side }: { side: Side }) {
  const { open, today, tabs } = await publicData(side)
  const s = SIDES[side]
  const places = tabs.filter((t) => t.open).length
  return (
    <div className="wrap">
      <header className="head"><div>
        <h1>{side === 'gta' ? 'Where do you want to work?' : 'Where do you want to volunteer?'}</h1>
        <p>{open.length ? `${open.length} ${open.length === 1 ? `${s.one} is` : `${s.many} are`} open in ${places} ${places === 1 ? 'country' : 'countries'}. Pick one to start.` : tabs.length ? 'Pick a country to see what it’s like.' : 'Internships abroad at companies and organizations'}</p>
      </div></header>
      {tabs.length === 0 && <section className="card tint r1 empty"><h2>New {s.many} are on the way</h2><p>We’re adding them now, so check back soon. Until then, you can look around on aiesec.org.</p><p><a className="btn" href={s.search} target="_blank" rel="noopener noreferrer">Search aiesec.org</a></p></section>}
      {tabs.length > 0 && <section aria-label="Map of countries">
        <WorldMap pins={tabs} side={side} />
        <p className="map-key"><span><i className="dot open" />Open {s.many}, with how many</span><span><i className="dot" />Nothing open right now</span><span className="slide">Slide the map sideways to see Asia</span></p>
      </section>}
      <section className="form"><h2>New here? Four steps</h2>
        <ol className="steps">{STEPS(side).map(([icon, title, text, href, label], i) => (
          <li key={title}><span className="step-icon"><Icon name={icon} size={24} /></span><div><h3>{i + 1}. {title}</h3><p>{text}</p><Link href={s.base + href}>{label}</Link></div></li>
        ))}</ol>
      </section>
      {open.length > 0 && <section className="form">
        <div className="head"><h2>Closing soonest</h2><Link href={`${s.base}/projects`}>See all {s.many}</Link></div>
        <ProjectTable side={side} plain showCountry programs={sortPrograms(open, { by: 'deadline', down: false }, today).slice(0, 5)} today={today} />
      </section>}
    </div>
  )
}
