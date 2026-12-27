import Link from 'next/link'
import { redirect } from 'next/navigation'
import { SignInForm } from '@/components/forms'
import { currentUser } from '@/lib/auth'
import { q } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const metadata = { title: { absolute: 'Admin sign-in | AIESEC in BINUS' }, robots: { index: false } }

export default async function Login() {
  if (await currentUser()) redirect('/admin')
  if (!(await q('select 1 from users limit 1')).length) redirect('/admin/setup')
  return (
    <main className="gate"><div className="card">
      <div><h1>Admin sign-in</h1><p className="muted">Manage the Global Volunteer and Global Talent pages</p></div>
      <SignInForm />
      <p className="small muted">Forgot your password? Ask an owner to set a new one.</p>
      <Link href="/">Back to the public site</Link>
    </div></main>
  )
}
