import Link from 'next/link'
import { deleteEntry } from '../../actions'
import { Done } from '@/components/done'
import { ConfirmButton, EntryForm } from '@/components/forms'
import { requireUser } from '@/lib/auth'
import { entriesOf } from '@/lib/content'
import { fmtDate } from '@/lib/programs'
import { SECTIONS } from '@/lib/sections'

export default async function AdminContent({ searchParams }: { searchParams: Promise<{ section?: string; done?: string }> }) {
  await requireUser()
  const sp = await searchParams
  const section = sp.section && Object.hasOwn(SECTIONS, sp.section) ? sp.section : 'faq'
  const s = SECTIONS[section]
  const rows = await entriesOf(section)
  return (
    <div className="wrap">
      <header className="head"><div><h1>Page content</h1><p>The text on every page except projects and prices</p></div><Link className="btn quiet" href={s.page}>View page</Link></header>
      <nav className="tabs" aria-label="Content sections">{Object.entries(SECTIONS).map(([k, v]) => <Link key={k} href={`/admin/content?section=${k}`} aria-current={k === section ? 'page' : undefined}>{v.label}</Link>)}</nav>
      <Done done={sp.done} />
      {rows.map((e) => (
        <details key={e.id} className="card" style={{ display: 'block' }}>
          <summary>{e.title} <span className="muted small" style={{ fontWeight: 400 }}>{[e.grp, e.date && fmtDate(e.date), s.url && !e.url && 'No link yet'].filter(Boolean).join(', ')}</span></summary>
          <EntryForm section={section} entry={e} nextPosition={0} />
          <div style={{ marginTop: 14 }}><ConfirmButton action={deleteEntry} id={e.id} label="Delete" ask={`Delete “${e.title}”? This can’t be undone.`} /></div>
        </details>
      ))}
      <section className="card"><h2>Add to {s.label}</h2><EntryForm key={`${section}-${rows.length}`} section={section} nextPosition={(rows.at(-1)?.position ?? 0) + 1} /></section>
    </div>
  )
}
