import Link from 'next/link'
import { ImportPrograms } from '@/components/import-programs'
import { requireUser } from '@/lib/auth'
import { allPrograms } from '@/lib/content'
import { programOptions } from '@/lib/program-options'
import { WORLD } from '@/lib/world'
import { adminHref, SIDES, sideOf } from '@/lib/sides'

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await requireUser()
  const side = sideOf((await searchParams).p)
  const [programs, { countries, names }] = await Promise.all([allPrograms(side), programOptions(side)])
  return (
    <div className="wrap">
      <header className="head"><div><h1>Paste from a sheet</h1><p>Add many {SIDES[side].many} at once. Nothing is saved until you press Save.</p></div><Link className="btn quiet" href={adminHref('/admin', side)}>Back to programs</Link></header>
      <ImportPrograms key={side} side={side} existing={programs} tabs={countries} names={names} world={WORLD.map((c) => c.name)} />
    </div>
  )
}
