'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { currentUser, endSession, login, requireOwner, requireUser, startSession } from '@/lib/auth'
import { q, tx } from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/password'
import { FIELDS, MAX_ROWS, planRows, type Row } from '@/lib/import'
import { cleanDate, cleanRp, cleanUrl, parseProgram, STATUSES, type Program } from '@/lib/programs'
import { SECTIONS, sectionOf } from '@/lib/sections'
import { adminHref, sideOf, type Side } from '@/lib/sides'
import { WORLD } from '@/lib/world'

// `n` changes on every attempt, so the form redraws with what the person typed.
export type FormState = { n: number; error?: string; ok?: string; values?: Record<string, string> }
const read = (fd: FormData, hide: string[] = []) =>
  Object.fromEntries([...fd].filter(([k, v]) => typeof v === 'string' && !k.startsWith('$') && !hide.includes(k)).map(([k, v]) => [k, String(v).slice(0, 10_000)])) as Record<string, string>
const idOf = (fd: FormData) => {
  const n = Number(fd.get('id'))
  return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : 0
}
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN = 10

/* Signing in */
export async function signIn(s: FormState, fd: FormData): Promise<FormState> {
  const v = read(fd, ['password'])
  const error = await login((v.email ?? '').trim().toLowerCase(), String(fd.get('password') ?? '').slice(0, 500))
  if (error) return { n: s.n + 1, error, values: v }
  redirect(v.next === 'import' ? '/admin/programs/import' : '/admin')
}
export async function signOut() {
  await endSession()
  redirect('/')
}

function accountError(name: string, email: string, password: string) {
  if (!name) return 'Enter a name.'
  if (!EMAIL.test(email)) return 'Enter a valid email address.'
  if (password.length < MIN) return `The password needs at least ${MIN} characters.`
}

export async function setUp(s: FormState, fd: FormData): Promise<FormState> {
  const v = read(fd, ['password', 'code'])
  const fail = (error: string) => ({ n: s.n + 1, error, values: v })
  if (process.env.NODE_ENV === 'production') {
    const code = process.env.SETUP_CODE
    if (!code) return fail('Add a SETUP_CODE setting to the site first, then use it here.')
    if (fd.get('code') !== code) return fail('That setup code isn’t right.')
  }
  const name = (v.name ?? '').trim(), email = (v.email ?? '').trim().toLowerCase(), password = String(fd.get('password') ?? '').slice(0, 500)
  const error = accountError(name, email, password)
  if (error) return fail(error)
  const hash = await hashPassword(password)
  const id = await tx(async (t) => {
    await t('lock table users in exclusive mode')
    if ((await t('select 1 from users limit 1')).length) return 0
    return (await t<{ id: number }>(`insert into users (name, email, password_hash, role) values ($1, $2, $3, 'owner') returning id`, [name, email, hash]))[0].id
  })
  if (!id) redirect('/admin/login')
  await startSession(id)
  redirect('/admin')
}

const knownCountry = async (name: string, side: Side) => (await q('select 1 from countries where name = $1 and product = $2', [name, side])).length > 0
const NO_COUNTRY = 'Pick a country from the list. You can add new ones on the Countries page.'

/* Programs */
export async function saveProgram(s: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser()
  const v = read(fd), side = sideOf(v.product)
  const r = parseProgram(v, side)
  if ('error' in r) return { n: s.n + 1, error: r.error, values: v }
  if (!(await knownCountry(r.value.country, side))) return { n: s.n + 1, error: NO_COUNTRY, values: v }
  const cols = Object.keys(r.value), vals = Object.values(r.value), id = idOf(fd)
  if (id) {
    const done = await q(`update programs set ${cols.map((c, i) => `${c} = $${i + 1}`).join(', ')}, updated_by = $${cols.length + 1}, updated_at = now() where id = $${cols.length + 2} and product = $${cols.length + 3} returning id`, [...vals, u.name, id, side])
    if (!done.length) return { n: s.n + 1, error: 'Someone deleted this program while you were editing. Add it again as a new one.', values: v }
  } else {
    await q(`insert into programs (${cols.join(', ')}, updated_by, product) values (${cols.map((_, i) => `$${i + 1}`).join(', ')}, $${cols.length + 1}, $${cols.length + 2})`, [...vals, u.name, side])
  }
  redirect(adminHref('/admin', side, { done: id ? 'saved' : 'added' }))
}
export async function deleteProgram(fd: FormData) {
  await requireUser()
  const [p] = await q<{ product: Side }>('delete from programs where id = $1 returning product', [idOf(fd)])
  redirect(adminHref('/admin', sideOf(p?.product), { done: 'deleted' }))
}

/* Prices */
export async function savePrice(s: FormState, fd: FormData): Promise<FormState> {
  await requireUser()
  const v = read(fd), country = (v.country ?? '').trim(), id = idOf(fd), side = sideOf(v.product)
  const fail = (error: string) => ({ n: s.n + 1, error, values: v })
  if (!(await knownCountry(country, side))) return fail(NO_COUNTRY)
  const nums: (number | null)[] = []
  for (const k of ['visa', 'flight', 'insurance', 'fee_low', 'fee_high', 'admin_fee']) {
    const raw = (v[k] ?? '').trim(), n = raw ? cleanRp(raw) : null
    if (raw && n == null) return fail('Amounts need to be numbers in rupiah, for example 4500000.')
    nums.push(n)
  }
  nums[5] ??= 0
  const link = v.link?.trim() ? cleanUrl(v.link.trim()) : null
  if (v.link?.trim() && !link) return fail('The link needs to be a full address starting with https://')
  const vals = [country, ...nums, link, (v.visa_note ?? '').trim(), side]
  if (id) await q('update prices set country=$1, visa=$2, flight=$3, insurance=$4, fee_low=$5, fee_high=$6, admin_fee=$7, link=$8, visa_note=$9 where product=$10 and id=$11', [...vals, id])
  else await q('insert into prices (country, visa, flight, insurance, fee_low, fee_high, admin_fee, link, visa_note, product) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', vals)
  redirect(adminHref('/admin/prices', side, { done: 'saved' }))
}
export async function deletePrice(fd: FormData) {
  await requireUser()
  const [p] = await q<{ product: Side }>('delete from prices where id = $1 returning product', [idOf(fd)])
  redirect(adminHref('/admin/prices', sideOf(p?.product), { done: 'deleted' }))
}

const COL_TYPES = `country text, host text, name text, weeks integer, requirement text, details_url text, fee integer, link text, deadline date,
  start_date date, end_date date, accommodation boolean, transportation boolean, meals text, status text, sdg text,
  field text, work_type text, salary text, about text`
const COLS = COL_TYPES.split(',').map((c) => c.trim().split(' ')[0])
export type ImportResult = { error?: string; added: number; updated: number; countries: number }
/** Saves pasted rows. Everything is checked again here, because the preview runs in the browser. */
export async function importPrograms(input: unknown, which: unknown): Promise<ImportResult> {
  const u = await requireUser(), side = sideOf(which)
  const none = { added: 0, updated: 0, countries: 0 }
  if (!Array.isArray(input) || !input.length) return { ...none, error: 'There’s nothing to save.' }
  if (input.length > MAX_ROWS) return { ...none, error: `Save up to ${MAX_ROWS} rows at once.` }
  const rows: Row[] = input.map((r) => Object.fromEntries(Object.keys(FIELDS).flatMap((k) => (typeof r?.[k] === 'string' && r[k].trim() ? [[k, r[k].trim().slice(0, 2000)]] : []))))
  const out = await tx(async (t) => {
    await t('lock table programs in share row exclusive mode') // two people pasting at once must not both add the same project
    const plans = planRows(rows, await t<Program>('select * from programs where product = $1 order by id', [side]), WORLD.map((c) => c.name), side)
    const add = plans.filter((p) => p.kind === 'new').map((p) => p.value!)
    const change = plans.filter((p) => p.kind === 'update').map((p) => ({ id: p.id, ...p.value! }))
    const made = await t(`insert into countries (product, name, position) select $2, x.name, (select coalesce(max(position), 0) from countries where product = $2) + x.n
      from jsonb_to_recordset($1::jsonb) as x(name text, n integer) on conflict (product, name) do nothing returning id`, [JSON.stringify([...new Set(add.concat(change).map((p) => p.country))].map((name, i) => ({ name, n: i + 1 }))), side])
    if (add.length) await t(`insert into programs (${COLS.join(', ')}, updated_by, product) select ${COLS.map((c) => `x.${c}`).join(', ')}, $2, $3 from jsonb_to_recordset($1::jsonb) as x(${COL_TYPES})`, [JSON.stringify(add), u.name, side])
    if (change.length) await t(`update programs p set ${COLS.map((c) => `${c} = x.${c}`).join(', ')}, updated_by = $2, updated_at = now() from jsonb_to_recordset($1::jsonb) as x(id integer, ${COL_TYPES}) where p.id = x.id`, [JSON.stringify(change), u.name])
    return { added: add.length, updated: change.length, countries: made.length }
  })
  revalidatePath('/', 'layout')
  return out
}

/** Changes many programs at once: a new status, or delete. */
export async function changePrograms(ids: number[], what: string) {
  const u = await requireUser()
  const list = Array.isArray(ids) ? ids.filter((n) => Number.isInteger(n) && n > 0 && n < 2 ** 31) : []
  if (what === 'delete') await q('delete from programs where id = any($1::int[])', [list])
  else if (STATUSES.includes(what)) await q('update programs set status = $2, updated_by = $3, updated_at = now() where id = any($1::int[])', [list, what, u.name])
  revalidatePath('/', 'layout')
}

/* Countries: each one is a tab in the public menu */
export async function addCountry(s: FormState, fd: FormData): Promise<FormState> {
  await requireUser()
  const name = String(fd.get('name') ?? '').trim(), side = sideOf(fd.get('product'))
  if (!WORLD.some((c) => c.name === name)) return { n: s.n + 1, error: 'Pick a country from the list.' }
  const made = await q('insert into countries (name, product, position) select $1, $2, coalesce(max(position), 0) + 1 from countries where product = $2 on conflict (product, name) do nothing returning id', [name, side])
  if (!made.length) return { n: s.n + 1, error: `${name} already has a tab.` }
  revalidatePath('/', 'layout')
  return { n: s.n + 1, ok: `${name} is now a tab in the menu.` }
}
export async function saveCountryIntro(s: FormState, fd: FormData): Promise<FormState> {
  await requireUser()
  await q('update countries set intro = $1 where id = $2', [String(fd.get('intro') ?? '').trim().slice(0, 2000), idOf(fd)])
  revalidatePath('/', 'layout')
  return { n: s.n + 1, ok: 'Saved.', values: { intro: String(fd.get('intro') ?? '') } }
}
export async function toggleCountry(fd: FormData) {
  await requireUser()
  await q('update countries set visible = not visible where id = $1', [idOf(fd)])
  revalidatePath('/', 'layout')
}
export async function moveCountry(fd: FormData) {
  await requireUser()
  const id = idOf(fd), step = fd.get('step') === 'up' ? -1 : 1
  await tx(async (t) => {
    const ids = (await t<{ id: number }>('select id from countries where product = (select product from countries where id = $1) order by position, id for update', [id])).map((c) => c.id)
    const from = ids.indexOf(id), to = from + step
    if (from < 0 || to < 0 || to >= ids.length) return
    ;[ids[from], ids[to]] = [ids[to], ids[from]]
    for (const [i, c] of ids.entries()) await t('update countries set position = $1 where id = $2', [i, c])
  })
  revalidatePath('/', 'layout')
}
export async function deleteCountry(fd: FormData) {
  await requireUser()
  await q('delete from countries c where id = $1 and not exists (select 1 from programs p where p.country = c.name and p.product = c.product) and not exists (select 1 from prices p where p.country = c.name and p.product = c.product)', [idOf(fd)])
  revalidatePath('/', 'layout')
}

/* Page content */
export async function saveEntry(s: FormState, fd: FormData): Promise<FormState> {
  await requireUser()
  const v = read(fd), id = idOf(fd), side = sideOf(v.product), sec = Object.hasOwn(SECTIONS, v.section) ? sectionOf(v.section, side) : null
  const fail = (error: string) => ({ n: s.n + 1, error, values: v })
  if (!sec) return fail('Pick a section first.')
  const title = (v.title ?? '').trim(), url = v.url?.trim() ? cleanUrl(v.url.trim()) : null, date = cleanDate(v.date ?? '')
  if (!title) return fail(`Fill in “${sec.title}”.`)
  if (v.url?.trim() && !url) return fail('The link needs to be a full address starting with https://')
  if (sec.date && !date) return fail('Enter a date.')
  const pos = Math.min(9999, Math.max(0, Math.round(Number(v.position)) || 0))
  const vals = [title, (v.body ?? '').trim(), (v.grp ?? '').trim(), url, date, pos, v.section, side]
  if (id) await q('update entries set title=$1, body=$2, grp=$3, url=$4, date=$5, position=$6 where section=$7 and product=$8 and id=$9', [...vals, id])
  else await q('insert into entries (title, body, grp, url, date, position, section, product) values ($1,$2,$3,$4,$5,$6,$7,$8)', vals)
  redirect(adminHref('/admin/content', side, { section: v.section, done: 'saved' }))
}
export async function deleteEntry(fd: FormData) {
  await requireUser()
  const [e] = await q<{ section: string; product: Side }>('delete from entries where id = $1 returning section, product', [idOf(fd)])
  redirect(adminHref('/admin/content', sideOf(e?.product), { section: e?.section ?? 'faq', done: 'deleted' }))
}

/* Accounts */
export async function addAccount(s: FormState, fd: FormData): Promise<FormState> {
  await requireOwner()
  const v = read(fd, ['password'])
  const name = (v.name ?? '').trim(), email = (v.email ?? '').trim().toLowerCase(), password = String(fd.get('password') ?? '').slice(0, 500)
  const error = accountError(name, email, password)
  if (error) return { n: s.n + 1, error, values: v }
  const made = await q('insert into users (name, email, password_hash, role) values ($1,$2,$3,$4) on conflict (email) do nothing returning id',
    [name, email, await hashPassword(password), v.role === 'owner' ? 'owner' : 'editor'])
  if (!made.length) return { n: s.n + 1, error: 'An account with that email already exists.', values: v }
  revalidatePath('/admin/accounts')
  return { n: s.n + 1, ok: `Added ${name}. Give them the password you just set, and ask them to change it.` }
}
export async function toggleAccount(fd: FormData) {
  const me = await requireOwner()
  const id = idOf(fd)
  if (id !== me.id) { // nobody can lock themselves out, so there is always an active owner
    await q('update users set active = not active where id = $1', [id])
    await q('delete from sessions where user_id = $1', [id])
  }
  redirect('/admin/accounts')
}
export async function resetPassword(s: FormState, fd: FormData): Promise<FormState> {
  await requireOwner()
  const password = String(fd.get('password') ?? '').slice(0, 500), id = idOf(fd)
  if (password.length < MIN) return { n: s.n + 1, error: `The password needs at least ${MIN} characters.` }
  await q('update users set password_hash = $1 where id = $2', [await hashPassword(password), id])
  await q('delete from sessions where user_id = $1', [id])
  return { n: s.n + 1, ok: 'Password changed. They need to sign in again.' }
}
export async function changeOwnPassword(s: FormState, fd: FormData): Promise<FormState> {
  const me = await currentUser()
  if (!me) redirect('/admin/login')
  const old = String(fd.get('old') ?? '').slice(0, 500), password = String(fd.get('password') ?? '').slice(0, 500)
  const [row] = await q<{ password_hash: string }>('select password_hash from users where id = $1', [me.id])
  if (!(await verifyPassword(old, row.password_hash))) return { n: s.n + 1, error: 'Your current password isn’t right.' }
  if (password.length < MIN) return { n: s.n + 1, error: `The new password needs at least ${MIN} characters.` }
  await q('update users set password_hash = $1 where id = $2', [await hashPassword(password), me.id])
  await q('delete from sessions where user_id = $1', [me.id])
  await startSession(me.id)
  return { n: s.n + 1, ok: 'Your password is changed.' }
}
