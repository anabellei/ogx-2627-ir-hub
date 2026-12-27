import { redirect } from 'next/navigation'
import { SetUpForm } from '@/components/forms'
import { q } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const metadata = { title: { absolute: 'Create the first admin | AIESEC in BINUS' }, robots: { index: false } }

export default async function Setup() {
  if ((await q('select 1 from users limit 1')).length) redirect('/admin/login')
  return (
    <main className="gate"><div className="card">
      <div><h1>Create the first admin</h1><p className="muted">This account is the owner and can add others. The page switches off once it exists.</p></div>
      <SetUpForm needsCode={process.env.NODE_ENV === 'production'} />
    </div></main>
  )
}
