import Link from 'next/link'
import { Goal } from '@/components/goal'
import { Icon } from '@/components/icons'
import { entriesOf } from '@/lib/content'
import { SIDES, type Side } from '@/lib/sides'

export async function About({ side }: { side: Side }) {
  const s = SIDES[side], gv = side === 'gv'
  const all = await entriesOf(side, 'fact', 'about', 'benefit', 'project', 'partner')
  const of = (s: string) => all.filter((e) => e.section === s)
  const regions = [...new Set(of('partner').map((e) => e.grp))]
  return (
    <div className="wrap">
      <header className="head"><div><h1>What is {s.name}?</h1><p>{gv ? 'Spend a few weeks abroad helping a local school or non-profit' : 'An internship abroad at a company or organization'}</p></div><Link className="btn" href={`${s.base}/projects`}>See {s.many}</Link></header>
      {of('fact').length > 0 && <dl className="numbers">{of('fact').map((e) => <div key={e.id}><dt>{e.title}</dt><dd>{e.body}</dd></div>)}</dl>}
      {of('benefit').length > 0 && <section className="form"><h2>Why join</h2><ul className="chips">{of('benefit').map((e) => <li key={e.id}><Icon name="check" size={19} />{e.title}{e.body && `: ${e.body}`}</li>)}</ul></section>}
      <section className="form"><h2>What you could work on</h2>
        <div className="sheet-box"><table className="sheet stackable"><thead><tr>{gv && <th>SDG</th>}<th>{gv ? 'Project' : 'Field'}</th><th>What you do</th></tr></thead>
          <tbody>{of('project').map((e) => <tr key={e.id}>{gv && <td className="lead"><Goal sdg={e.grp} /></td>}<td data-label={gv ? 'Project' : 'Field'} className={gv ? 'nowrap' : 'lead nowrap'}><Link href={`${s.base}/projects?q=${encodeURIComponent(e.title)}`}><strong>{e.title}</strong></Link></td><td data-label="What you do">{e.body}</td></tr>)}</tbody></table></div>
        {gv && <p className="muted">SDGs are the 17 Sustainable Development Goals of the United Nations.</p>}
      </section>
      {of('about').length > 0 && <section className="form"><h2>Read more</h2><div className="folds">{of('about').map((e) => <details key={e.id}><summary>{e.title}</summary><p className="pre">{e.body}</p></details>)}</div></section>}
      {regions.length > 0 && <section className="form"><h2>Partner countries</h2>
        <div className="sheet-box"><table className="sheet"><tbody>{regions.map((r) => <tr key={r}><td><strong>{r}</strong></td><td>{of('partner').filter((e) => e.grp === r).map((e) => e.title).join(', ')}</td></tr>)}</tbody></table></div>
      </section>}
    </div>
  )
}
