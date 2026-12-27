import { entriesOf } from '@/lib/content'
import type { Side } from '@/lib/sides'

export async function Links({ side }: { side: Side }) {
  const all = await entriesOf(side, 'link', 'faq')
  const links = all.filter((e) => e.section === 'link'), faq = all.filter((e) => e.section === 'faq')
  return (
    <div className="wrap">
      <header className="head"><div><h1>Links and help</h1><p>Sign up, follow us, or ask a question</p></div></header>
      <div className="sheet-box"><table className="sheet links">
        {[...new Set(links.map((e) => e.grp))].map((g) => (
          <tbody key={g}>
            <tr className="band"><th colSpan={2} scope="colgroup">{g || 'Other'}</th></tr>
            {links.filter((e) => e.grp === g).map((e) => (
              <tr key={e.id}><td><strong>{e.title}</strong></td><td className="num">{e.url ? <a className="btn slim" href={e.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${e.title}`}>Open</a> : <span className="muted">Coming soon</span>}</td></tr>
            ))}
          </tbody>
        ))}
      </table></div>
      <section className="form"><h2>Common questions</h2>
        {faq.length > 0 && <div className="folds">{faq.map((e) => <details key={e.id}><summary>{e.title}</summary><p className="pre">{e.body}</p></details>)}</div>}
        <p className="muted">{faq.length ? 'Still have a question?' : 'No questions here yet.'} Ask your EP (exchange participant) mentor or manager.</p>
      </section>
    </div>
  )
}
