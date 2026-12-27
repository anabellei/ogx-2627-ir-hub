import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { About } from '@/components/views/about'
import { countryTitle, CountryView } from '@/components/views/country'
import { Links } from '@/components/views/links'
import { Prices } from '@/components/views/prices'
import { Projects } from '@/components/views/projects'
import { Standards } from '@/components/views/standards'
import { Start } from '@/components/views/start'
import { Timeline } from '@/components/views/timeline'

// The Global Talent side: the same pages as the Global Volunteer side, under /gta.
const PAGES = new Map([['prices', ['Cost', Prices]], ['timeline', ['Timeline', Timeline]], ['standards', ['What you get', Standards]], ['about', ['About', About]], ['links', ['Links and help', Links]]] as const)
type Props = { params: Promise<{ path?: string[] }>; searchParams: Promise<{ q?: string | string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [page, slug] = (await params).path ?? []
  if (!page) return {}
  return { title: page === 'projects' ? 'All internships' : page === 'country' ? await countryTitle('gta', slug ?? '') : (PAGES.get(page as 'about')?.[0] ?? 'Not found') }
}

export default async function Page({ params, searchParams }: Props) {
  const path = (await params).path ?? [], [page, slug] = path
  if (!page) return <Start side="gta" />
  if (page === 'country' && path.length === 2) return <CountryView side="gta" slug={slug} />
  if (path.length > 1) notFound()
  if (page === 'projects') return <Projects side="gta" q={(await searchParams).q} />
  const View = PAGES.get(page as 'about')?.[1]
  if (!View) notFound()
  return <View side="gta" />
}
