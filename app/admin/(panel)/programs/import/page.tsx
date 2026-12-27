import Link from 'next/link'
import { ImportPrograms } from '@/components/import-programs'
import { requireUser } from '@/lib/auth'
import { allPrograms } from '@/lib/content'
import { programOptions } from '@/lib/program-options'
import { WORLD } from '@/lib/world'

export default async function ImportPage() {
  await requireUser()
  const [programs, { countries, names }] = await Promise.all([allPrograms(), programOptions()])
  return (
    <div className="wrap">
      <header className="head"><div><h1>Paste from a sheet</h1><p>Add many projects at once. Nothing is saved until you press Save.</p></div><Link className="btn quiet" href="/admin">Back to programs</Link></header>
      <ImportPrograms existing={programs} tabs={countries} names={names} world={WORLD.map((c) => c.name)} />
    </div>
  )
}
