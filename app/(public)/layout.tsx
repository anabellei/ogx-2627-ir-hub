import type { Metadata } from 'next'
import { PublicShell } from '@/components/public-shell'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: { default: 'Global Volunteer | AIESEC in BINUS', template: '%s | Global Volunteer, AIESEC in BINUS' },
  description: 'Find a volunteering project abroad with AIESEC in BINUS: open projects, fees, deadlines and what to expect.',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PublicShell side="gv">{children}</PublicShell>
}
