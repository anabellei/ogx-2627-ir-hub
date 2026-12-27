import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { deleteProgram } from '@/app/admin/actions'
import { ConfirmButton, ProgramForm } from '@/components/forms'
import { requireUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { programOptions } from '@/lib/program-options'
import { warningsFor, type Program } from '@/lib/programs'
import { adminHref, sideOf } from '@/lib/sides'

export default async function EditProgram({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  await requireUser()
  const { id } = await params
  const [p] = /^\d{1,9}$/.test(id) ? await q<Program>('select * from programs where id = $1', [id]) : []
  if (!p) notFound()
  if (sideOf((await searchParams).p) !== p.product) redirect(adminHref(`/admin/programs/${p.id}`, p.product)) // keeps the menu on the right program
  const warn = warningsFor(p)
  return (
    <div className="wrap">
      <header className="head"><div><h1>{p.name}</h1><p>{p.country}{p.host && `, ${p.host}`}</p></div><Link className="btn quiet" href={adminHref('/admin', p.product)}>Back to programs</Link></header>
      {warn.length > 0 && <div className="card tint r3"><h3>Please check</h3><ul style={{ paddingLeft: 20 }}>{warn.map((w) => <li key={w}>{w}</li>)}</ul></div>}
      <section className="card"><ProgramForm side={p.product} isNew={false} program={p} {...(await programOptions(p.product))} /></section>
      <section className="card"><h2>Delete this program</h2>
        <p className="muted">Expired programs can stay, because they’re greyed out for visitors. Deleting can’t be undone.</p>
        <ConfirmButton action={deleteProgram} id={p.id} label="Delete program" ask={`Delete ${p.name}, ${p.country}? This can’t be undone.`} />
      </section>
    </div>
  )
}
