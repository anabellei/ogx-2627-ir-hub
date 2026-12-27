import Link from 'next/link'
import { ProgramForm } from '@/components/forms'
import { requireUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { programOptions } from '@/lib/program-options'
import type { Program } from '@/lib/programs'

export default async function NewProgram({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  await requireUser()
  const { from } = await searchParams
  const [copy] = /^\d{1,9}$/.test(from ?? '') ? await q<Program>('select * from programs where id = $1', [from]) : []
  return (
    <div className="wrap">
      <header className="head"><div><h1>Add a program</h1><p>{copy ? `Copied from ${copy.name}, ${copy.country}. Change what’s different.` : 'It shows on the public site as soon as you add it.'}</p></div><Link className="btn quiet" href="/admin">Cancel</Link></header>
      <section className="card"><ProgramForm isNew program={copy} {...(await programOptions())} /></section>
    </div>
  )
}
