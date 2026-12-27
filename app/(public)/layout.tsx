import { Shell } from '@/components/shell'
import { publicData } from '@/lib/content'
import { countryHref } from '@/lib/programs'

export const dynamic = 'force-dynamic'

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { tabs } = await publicData()
  return (
    <Shell title="Global Volunteer" sub="AIESEC in BINUS" foot={<a href="/admin/login">Admin sign-in</a>}
      nav={[
        { items: [{ href: '/', label: 'Start here', icon: 'flag' }] },
        { items: [{ href: '/projects', label: 'All projects', icon: 'globe', subs: tabs.map((c) => ({ href: countryHref(c.name), label: c.name, count: c.open })) }] },
        {
          label: 'Guide',
          items: [
            { href: '/prices', label: 'Cost', icon: 'wallet' }, { href: '/timeline', label: 'Timeline', icon: 'calendar' }, { href: '/standards', label: 'What you get', icon: 'gift' },
            { href: '/about', label: 'About', icon: 'info' }, { href: '/links', label: 'Links and help', icon: 'link' },
          ],
        },
      ]}>
      {children}
    </Shell>
  )
}
