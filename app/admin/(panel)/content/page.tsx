import Link from 'next/link'
import { deleteEntry } from '../../actions'
import { Done } from '@/components/done'
import { ConfirmButton, EntryForm } from '@/components/forms'
import { requireUser } from '@/lib/auth'
import { entriesOf } from '@/lib/content'
import { fmtDate } from '@/lib/programs'
import { SECTIONS, sectionOf } from '@/lib/sections'
import { adminHref, SIDES, sideOf } from '@/lib/sides'

export default async function AdminContent({ searchParams }: { searchParams: Promise<{ section?: string; done?: string; p?: string }> }) {
  await requireUser()
  const sp = await searchParams, side = sideOf(sp.p)
  const section = sp.section && Object.hasOwn(SECTIONS, sp.section) ? sp.section : 'faq'
  const s = sectionOf(section, side)
  const rows = await entriesOf(side, section)
  return (
    <div className="wrap">
      <header className="head"><div><h1>Page content</h1><p>The text on the {SIDES[side].name} pages, except {SIDES[side].many} and prices</p></div><Link className="btn quiet" href={SIDES[side].base + s.page}>View page</Link></header>
      <nav className="tabs" aria-label="Content sections">{Object.keys(SECTIONS).map((k) => <Link key={k} href={adminHref('/admin/content', side, { section: k })} aria-current={k === section ? 'page' : undefined}>{sectionOf(k, side).label}</Link>)}</nav>
      <Done done={sp.done} />
      {rows.map((e) => (
        <details key={e.id} className="card" style={{ display: 'block' }}>
          <summary>{e.title} <span className="muted small" style={{ fontWeight: 400 }}>{[e.grp, e.date && fmtDate(e.date), s.url && !e.url && 'No link yet'].filter(Boolean).join(', ')}</span></summary>
          <EntryForm side={side} section={section} entry={e} nextPosition={0} />
          <div style={{ marginTop: 14 }}><ConfirmButton action={deleteEntry} id={e.id} label="Delete" ask={`Delete “${e.title}”? This can’t be undone.`} /></div>
        </details>
      ))}
      <section className="card"><h2>Add to {s.label}</h2><EntryForm side={side} key={`${side}-${section}-${rows.length}`} section={section} nextPosition={(rows.at(-1)?.position ?? 0) + 1} /></section>
    </div>
  )
}
