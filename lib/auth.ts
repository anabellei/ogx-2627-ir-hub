import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { q } from './db'
import { hashPassword, verifyPassword } from './password'

export type User = { id: number; name: string; email: string; role: 'owner' | 'editor'; active: boolean }
const COOKIE = 'gv_session'
const DAYS = 14
const sha = (s: string) => createHash('sha256').update(s).digest('hex')

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const [u] = await q<User>(
    `select u.id, u.name, u.email, u.role, u.active from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now() and u.active`, [sha(token)])
  return u ?? null
})

export async function requireUser() {
  const u = await currentUser()
  if (!u) redirect('/admin/login')
  return u
}

export async function requireOwner() {
  const u = await requireUser()
  if (u.role !== 'owner') redirect('/admin')
  return u
}

export async function startSession(userId: number) {
  const token = randomBytes(32).toString('base64url')
  await q('delete from sessions where expires_at < now()')
  await q(`insert into sessions values ($1, $2, now() + make_interval(days => $3))`, [sha(token), userId, DAYS])
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DAYS * 86400,
  })
}

export async function endSession() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await q('delete from sessions where token_hash = $1', [sha(token)])
  jar.delete(COOKIE)
}

let dummy: Promise<string> | undefined
/** Returns an error message, or null once signed in. */
export async function login(email: string, password: string): Promise<string | null> {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'local'
  await q(`delete from login_attempts where at < now() - interval '15 minutes'`)
  const [n] = await q<{ pair: number; ip: number }>(
    `select count(*) filter (where email = $2)::int as pair, count(*)::int as ip from login_attempts where ip = $1`, [ip, email])
  if (n.pair >= 8 || n.ip >= 40) return 'Too many attempts. Wait 15 minutes, then try again.'
  const [u] = await q<{ id: number; password_hash: string; active: boolean }>('select id, password_hash, active from users where email = $1', [email])
  // Check a dummy hash for unknown emails, so timing doesn't reveal which accounts exist.
  const ok = await verifyPassword(password, u?.password_hash ?? (await (dummy ??= hashPassword('no such account'))))
  if (!u || !ok || !u.active) {
    await q('insert into login_attempts (ip, email) values ($1, $2)', [ip, email])
    return 'That email and password don’t match an active account.'
  }
  await q('delete from login_attempts where ip = $1 and email = $2', [ip, email])
  await startSession(u.id)
  return null
}
