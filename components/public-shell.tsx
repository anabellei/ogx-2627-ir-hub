import { publicData } from '@/lib/content'
import { countryHref } from '@/lib/programs'
import { SIDES, type Side } from '@/lib/sides'
import { Shell } from './shell'

export async function PublicShell({ side, children }: { side: Side; children: React.ReactNode }) {
  const { tabs } = await publicData(side)
  const s = SIDES[side], b = s.base
  return (
    <Shell side={side} title={s.name} sub="AIESEC in BINUS" foot={<a href="/admin/login">Admin sign-in</a>}
      nav={[
        { items: [{ href: b || '/', label: 'Start here', icon: 'flag' }] },
        { items: [{ href: `${b}/projects`, label: `All ${s.many}`, icon: 'globe', subs: tabs.map((c) => ({ href: countryHref(c.name, side), label: c.name, count: c.open })) }] },
        {
          label: 'Guide',
          items: [
            { href: `${b}/prices`, label: 'Cost', icon: 'wallet' }, { href: `${b}/timeline`, label: 'Timeline', icon: 'calendar' }, { href: `${b}/standards`, label: 'What you get', icon: 'gift' },
            { href: `${b}/about`, label: 'About', icon: 'info' }, { href: `${b}/links`, label: 'Links and help', icon: 'link' },
          ],
        },
      ]}>
      {children}
    </Shell>
  )
}
