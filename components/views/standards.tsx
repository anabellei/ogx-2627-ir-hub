import { entriesOf } from '@/lib/content'
import type { Side } from '@/lib/sides'

export async function Standards({ side }: { side: Side }) {
  const all = await entriesOf(side, 'standard_intro', 'standard_home', 'standard_host')
  const items = all.filter((e) => e.section !== 'standard_intro')
  const order = ['Before you go', 'When you arrive', 'During your project', 'Going home']
  const phases = [...order, ...new Set(items.map((e) => e.grp).filter((g) => !order.includes(g)))].filter((g) => items.some((e) => e.grp === g))
  return (
    <div className="wrap">
      <header className="head"><div><h1>What you get</h1><p>The help you can count on, in the order it happens</p></div></header>
      <ol className="journey">
        {phases.map((g, i) => (
          <li key={g}>
            <span className="journey-n" aria-hidden="true">{i + 1}</span>
            <section className="form"><h2>{g || 'Other'}</h2>
              <div className="sheet-box"><table className="sheet stackable">
                <thead><tr><th style={{ width: '24%' }}>What</th><th>How it works</th><th style={{ width: 170 }}>Who helps you</th></tr></thead>
                <tbody>{items.filter((e) => e.grp === g).sort((a, b) => a.section.localeCompare(b.section)).map((e) => (
                  <tr key={e.id}><td className="lead"><strong>{e.title}</strong></td><td data-label="How it works" className="pre">{e.body}</td>
                    <td data-label="Who helps you"><span className={`who ${e.section === 'standard_home' ? 'us' : ''}`}>{e.section === 'standard_home' ? 'AIESEC in BINUS' : 'Partner abroad'}</span></td></tr>
                ))}</tbody>
              </table></div>
            </section>
          </li>
        ))}
      </ol>
      <div className="folds">{all.filter((e) => e.section === 'standard_intro').map((e) => <details key={e.id}><summary>{e.title}</summary><p className="pre">{e.body}</p></details>)}</div>
      <p className="muted">Questions? Ask your EP (exchange participant) mentor or manager.</p>
    </div>
  )
}
