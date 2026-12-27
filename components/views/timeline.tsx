import { Gantt } from '@/components/gantt'
import { entriesOf, publicData } from '@/lib/content'
import { fmtDate } from '@/lib/programs'
import type { Side } from '@/lib/sides'

export async function Timeline({ side }: { side: Side }) {
  const [dates, { items, today }] = await Promise.all([entriesOf(side, 'timeline'), publicData(side)])
  dates.sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'))
  return (
    <div className="wrap">
      <header className="head"><div><h1>When does it happen?</h1><p>Apply before the orange mark; the blue bar is your time abroad.</p></div></header>
      <Gantt side={side} programs={items} today={today} />
      {dates.length > 0 && <section className="form"><h2>Key dates</h2>
        <div className="sheet-box"><table className="sheet"><tbody>{dates.map((d) => <tr key={d.id}><td><strong>{d.title}</strong></td><td className="nowrap">{fmtDate(d.date)}</td><td>{d.body}</td></tr>)}</tbody></table></div>
        <p className="muted">Dates can change, so follow our announcements.</p>
      </section>}
    </div>
  )
}
