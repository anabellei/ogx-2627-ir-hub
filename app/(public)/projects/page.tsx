import { Projects } from '@/components/views/projects'

export const metadata = { title: 'All projects' }

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return <Projects side="gv" q={(await searchParams).q} />
}
