import { signOut } from '../actions'
import { PublicLink, Shell } from '@/components/shell'
import { requireUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'
export const metadata = { title: { absolute: 'Admin | AIESEC in BINUS' }, robots: { index: false } }

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser()
  return (
    <Shell title="Admin" sub="AIESEC in BINUS"
      nav={[
        { items: [{ href: '/admin', label: 'Programs', icon: 'grid' }, { href: '/admin/countries', label: 'Countries', icon: 'globe' }, { href: '/admin/prices', label: 'Prices', icon: 'wallet' }, { href: '/admin/content', label: 'Page content', icon: 'text' }] },
        { label: 'Manage', items: [{ href: '/admin/accounts', label: u.role === 'owner' ? 'Accounts' : 'Your account', icon: 'people' }] },
      ]}
      foot={<><span><strong>{u.name}</strong></span><PublicLink /><form action={signOut}><button className="linkish">Sign out</button></form></>}>
      {children}
    </Shell>
  )
}
