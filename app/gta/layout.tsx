import type { Metadata } from 'next'
import { PublicShell } from '@/components/public-shell'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: { default: 'Global Talent | AIESEC in BINUS', template: '%s | Global Talent, AIESEC in BINUS' },
  description: 'Find an internship abroad with AIESEC in BINUS: open internships, fees, deadlines and what to expect.',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PublicShell side="gta">{children}</PublicShell>
}
