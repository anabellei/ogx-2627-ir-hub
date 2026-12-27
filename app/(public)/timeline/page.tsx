import { Gantt } from '@/components/gantt'
import { entriesOf, publicData } from '@/lib/content'
import { fmtDate } from '@/lib/programs'

export const metadata = { title: 'Timeline' }

export default async function Timeline() {
  const [dates, { items, today }] = await Promise.all([entriesOf('timeline'), publicData()])
  dates.sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'))
  return (
    <div className="wrap">
      <header className="head"><div><h1>When does it happen?</h1><p>Apply before the orange mark; the blue bar is your time abroad.</p></div></header>
      <Gantt programs={items} today={today} />
      {dates.length > 0 && <section className="form"><h2>Key dates</h2>
        <div className="sheet-box"><table className="sheet"><tbody>{dates.map((d) => <tr key={d.id}><td><strong>{d.title}</strong></td><td className="nowrap">{fmtDate(d.date)}</td><td>{d.body}</td></tr>)}</tbody></table></div>
        <p className="muted">Dates can change, so follow our announcements.</p>
      </section>}
    </div>
  )
}
