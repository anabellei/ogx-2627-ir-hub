import Link from 'next/link'
import { AdminPrograms } from '@/components/admin-programs'
import { Done } from '@/components/done'
import { requireUser } from '@/lib/auth'
import { allPrograms } from '@/lib/content'
import { daysBetween, stateOf, todayJakarta, warningsFor } from '@/lib/programs'

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireUser()
  const [programs, { done }] = await Promise.all([allPrograms(), searchParams])
  const today = todayJakarta()
  const open = programs.filter((p) => stateOf(p, today) === 'open')
  const stats: [number, string][] = [
    [open.length, 'Open'],
    [open.filter((p) => daysBetween(today, p.deadline) <= 7).length, 'Close within 7 days'],
    [programs.filter((p) => stateOf(p, today) === 'expired').length, 'Expired'],
    [programs.filter((p) => warningsFor(p).length).length, 'Need checking'],
  ]
  return (
    <div className="wrap">
      <header className="head"><div><h1>Programs</h1><p>Everything on the public project list</p></div><div className="row"><Link className="btn quiet" href="/admin/programs/new">Add one</Link><Link className="btn" href="/admin/programs/import">Paste from a sheet</Link></div></header>
      <Done done={done} />
      <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
        {stats.map(([n, l], i) => <div key={l} className={`card stat ${i ? '' : 'tint'}`}><b>{n}</b><span className="muted">{l}</span></div>)}
      </div>
      <AdminPrograms programs={programs} today={today} />
    </div>
  )
}
