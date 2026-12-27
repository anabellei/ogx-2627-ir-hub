import { ProjectTable } from '@/components/project-table'
import { publicData } from '@/lib/content'

export const metadata = { title: 'All projects' }

export default async function Projects({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ items, today }, { q }] = await Promise.all([publicData(), searchParams])
  const query = typeof q === 'string' ? q : ''
  return (
    <div className="wrap">
      <header className="head"><div><h1>All projects</h1><p>Press a project’s name to read more. Press a column title to sort.</p></div></header>
      <ProjectTable key={query} query={query} showCountry programs={items} today={today} />
    </div>
  )
}
