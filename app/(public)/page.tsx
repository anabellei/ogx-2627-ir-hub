import Link from 'next/link'
import { Icon } from '@/components/icons'
import { ProjectTable } from '@/components/project-table'
import { WorldMap } from '@/components/world-map'
import { publicData } from '@/lib/content'
import { sortPrograms } from '@/lib/programs'

const STEPS = [
  ['globe', 'Pick a country', 'Tap it on the map, or use the menu.', '/projects', 'See all projects'],
  ['wallet', 'Check the cost', 'Flight, insurance and fees, added up.', '/prices', 'Compare costs'],
  ['send', 'Apply on aiesec.org', 'Press Apply on the project you like.', '/timeline', 'See deadlines'],
  ['gift', 'Get ready to go', 'We help you before, during and after.', '/standards', 'See what you get'],
]

export default async function Start() {
  const { open, today, tabs } = await publicData()
  const places = tabs.filter((t) => t.open).length
  return (
    <div className="wrap">
      <header className="head"><div>
        <h1>Where do you want to volunteer?</h1>
        <p>{open.length ? `${open.length} ${open.length === 1 ? 'project is' : 'projects are'} open in ${places} ${places === 1 ? 'country' : 'countries'}. Pick one to start.` : 'Pick a country to see what it’s like.'}</p>
      </div></header>
      <section aria-label="Map of countries">
        <WorldMap pins={tabs} />
        <p className="map-key"><span><i className="dot open" />Open projects, with how many</span><span><i className="dot" />Nothing open right now</span><span className="slide">Slide the map sideways to see Asia</span></p>
      </section>
      <section className="form"><h2>New here? Four steps</h2>
        <ol className="steps">{STEPS.map(([icon, title, text, href, label], i) => (
          <li key={title}><span className="step-icon"><Icon name={icon} size={24} /></span><div><h3>{i + 1}. {title}</h3><p>{text}</p><Link href={href}>{label}</Link></div></li>
        ))}</ol>
      </section>
      <section className="form">
        <div className="head"><h2>Closing soonest</h2><Link href="/projects">See all projects</Link></div>
        <ProjectTable plain showCountry programs={sortPrograms(open, { by: 'deadline', down: false }, today).slice(0, 5)} today={today} />
      </section>
    </div>
  )
}
