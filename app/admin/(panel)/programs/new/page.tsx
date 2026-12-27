import Link from 'next/link'
import { ProgramForm } from '@/components/forms'
import { requireUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { programOptions } from '@/lib/program-options'
import type { Program } from '@/lib/programs'
import { adminHref, SIDES, sideOf } from '@/lib/sides'

export default async function NewProgram({ searchParams }: { searchParams: Promise<{ from?: string; p?: string }> }) {
  await requireUser()
  const { from, p } = await searchParams
  const [copy] = /^\d{1,9}$/.test(from ?? '') ? await q<Program>('select * from programs where id = $1', [from]) : []
  const side = copy?.product ?? sideOf(p)
  return (
    <div className="wrap">
      <header className="head"><div><h1>Add {side === 'gta' ? 'an internship' : 'a project'}</h1><p>{copy ? `Copied from ${copy.name}, ${copy.country}. Change what’s different.` : `It shows on the ${SIDES[side].name} pages as soon as you add it.`}</p></div><Link className="btn quiet" href={adminHref('/admin', side)}>Cancel</Link></header>
      <section className="card"><ProgramForm key={side} side={side} isNew program={copy} {...(await programOptions(side))} /></section>
    </div>
  )
}
