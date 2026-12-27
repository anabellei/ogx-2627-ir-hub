'use client'
import { useActionState, useEffect, useState } from 'react'
import * as act from '@/app/admin/actions'
import type { FormState } from '@/app/admin/actions'
import { GOALS, MEALS, STATUSES, WORK_TYPES, type Entry, type Price, type Program } from '@/lib/programs'
import { sectionOf } from '@/lib/sections'
import { SIDES, type Side } from '@/lib/sides'

type Action = (s: FormState, fd: FormData) => Promise<FormState>
type Vals = Record<string, string>

function Form({ action, submit, children, initial }: { action: Action; submit: string; initial?: Vals; children: (v: Vals) => React.ReactNode }) {
  const [s, run, busy] = useActionState(action, { n: 0 })
  return (
    <form action={run} className="form" key={s.n}>
      {s.error && <p className="msg err" role="alert">{s.error}</p>}
      {s.ok && <p className="msg ok" role="status">{s.ok}</p>}
      {children(s.values ?? initial ?? {})}
      <div className="row"><button className="btn" disabled={busy}>{busy ? 'Saving…' : submit}</button></div>
    </form>
  )
}
function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}
const strings = (o: object | undefined): Vals | undefined =>
  o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === true ? 'on' : v == null || v === false ? '' : String(v)]))

const SideField = ({ side }: { side: Side }) => <input type="hidden" name="product" value={side} />

function CountrySelect({ countries, value }: { countries: string[]; value?: string }) {
  return <select name="country" required defaultValue={value ?? ''}><option value="" disabled>Pick a country</option>{countries.map((c) => <option key={c}>{c}</option>)}</select>
}
export function AddCountryForm({ side, options }: { side: Side; options: string[] }) {
  return <Form action={act.addCountry} submit="Add country tab">{() => <><SideField side={side} /><Field label="Country"><select name="name" required defaultValue=""><option value="" disabled>Pick a country</option>{options.map((c) => <option key={c}>{c}</option>)}</select></Field></>}</Form>
}
export function CountryIntroForm({ id, intro }: { id: number; intro: string }) {
  return (
    <Form action={act.saveCountryIntro} submit="Save text" initial={{ intro }}>{(v) => <>
      <input type="hidden" name="id" value={id} />
      <Field label="Short intro" hint="Optional. Shows at the top of the country’s page"><textarea name="intro" rows={3} defaultValue={v.intro} /></Field>
    </>}</Form>
  )
}

export function ConfirmButton({ action, id, label, ask }: { action: (fd: FormData) => Promise<void>; id: number; label: string; ask: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(ask)) e.preventDefault() }}>
      <input type="hidden" name="id" value={id} /><button className="btn danger slim">{label}</button>
    </form>
  )
}

export function SignInForm() {
  // Projects sent by the Slot Finder wait in this tab until the person has signed in.
  const [next, setNext] = useState('')
  useEffect(() => {
    const h = window.location.hash
    if (h.startsWith('#projects=')) sessionStorage.setItem('handoff', h.slice(10))
    if (sessionStorage.getItem('handoff')) setNext('import')
  }, [])
  return (
    <Form action={act.signIn} submit="Sign in">{(v) => <>
      <input type="hidden" name="next" value={next} />
      <Field label="Email"><input name="email" type="email" autoComplete="username" required defaultValue={v.email} /></Field>
      <Field label="Password"><input name="password" type="password" autoComplete="current-password" required /></Field>
    </>}</Form>
  )
}
const NewPassword = ({ label = 'Password' }) => (
  <Field label={label} hint="At least 10 characters"><input name="password" type="password" autoComplete="new-password" minLength={10} required /></Field>
)
export function SetUpForm({ needsCode }: { needsCode: boolean }) {
  return (
    <Form action={act.setUp} submit="Create account">{(v) => <>
      {needsCode && <Field label="Setup code" hint="The SETUP_CODE value from the site’s settings"><input name="code" type="password" autoComplete="off" required /></Field>}
      <Field label="Name"><input name="name" autoComplete="name" required defaultValue={v.name} /></Field>
      <Field label="Email"><input name="email" type="email" autoComplete="username" required defaultValue={v.email} /></Field>
      <NewPassword />
    </>}</Form>
  )
}

export function ProgramForm({ side, program, countries, names, fields, isNew }: { side: Side; program?: Partial<Program>; countries: string[]; names: string[]; fields: string[]; isNew: boolean }) {
  const gv = side === 'gv', s = SIDES[side]
  return (
    <Form action={act.saveProgram} submit={isNew ? `Add ${s.one}` : 'Save changes'} initial={strings(program)}>{(v) => <>
      <SideField side={side} />
      {!isNew && <input type="hidden" name="id" value={program!.id} />}
      <div className="cols">
        <Field label={gv ? 'Project name' : 'Internship title'}><input name="name" list="names" required defaultValue={v.name} /></Field>
        <Field label="Country"><CountrySelect countries={countries} value={v.country} /></Field>
        <Field label={gv ? 'Host city or committee' : 'Company or city'}><input name="host" defaultValue={v.host} /></Field>
      </div>
      <datalist id="fields">{fields.map((n) => <option key={n} value={n} />)}</datalist>
      <datalist id="names">{names.map((n) => <option key={n} value={n} />)}</datalist>
      <div className="cols">
        <Field label="Application deadline" hint="Shows as expired the day after"><input name="deadline" type="date" required defaultValue={v.deadline} /></Field>
        <Field label={`${s.One} starts`}><input name="start_date" type="date" defaultValue={v.start_date} /></Field>
        <Field label={`${s.One} ends`}><input name="end_date" type="date" defaultValue={v.end_date} /></Field>
        <Field label="Duration in weeks"><input name="weeks" type="number" min="1" max="78" defaultValue={v.weeks} /></Field>
      </div>
      <div className="cols">
        <Field label={`${s.fee} (Rp)`} hint={gv ? 'Without the Rp3.000.000 administration fee. Enter 0 if there’s none' : 'Empty means Rp4.000.000 for on-site or partly remote'}><input name="fee" inputMode="numeric" required={gv} defaultValue={v.fee} placeholder={gv ? '1700000' : '4000000'} /></Field>
        <Field label="Status"><select name="status" defaultValue={v.status || STATUSES[0]}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Meals"><select name="meals" defaultValue={v.meals || MEALS[0]}>{MEALS.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Requirement"><input name="requirement" defaultValue={v.requirement} placeholder={gv ? 'Females only' : 'Final-year or fresh graduate'} /></Field>
        {!gv && <>
          <Field label="Field"><input name="field" list="fields" defaultValue={v.field} placeholder="Marketing" /></Field>
          <Field label="Where you work"><select name="work_type" required defaultValue={v.work_type || WORK_TYPES[0]}>{WORK_TYPES.map((w) => <option key={w}>{w}</option>)}</select></Field>
          <Field label="Salary" hint="In your own words"><input name="salary" maxLength={80} defaultValue={v.salary} placeholder="About Rp5.000.000 a month" /></Field>
        </>}
        {gv && <Field label="SDG"><select name="sdg" defaultValue={v.sdg}><option value="">Automatic, from the project name</option>{Object.entries(GOALS).map(([n, [name]]) => <option key={n} value={`SDG ${n}`}>SDG {n}: {name}</option>)}</select></Field>}
      </div>
      <div className="row">
        <label className="check"><input type="checkbox" name="accommodation" defaultChecked={v.accommodation === 'on'} />Accommodation provided</label>
        <label className="check"><input type="checkbox" name="transportation" defaultChecked={v.transportation === 'on'} />Transport on first work day</label>
      </div>
      <Field label="Short description" hint="Optional. Shows when someone opens the row"><textarea name="about" rows={3} defaultValue={v.about} /></Field>
      <Field label={`${s.One} link on aiesec.org`}><input name="link" type="url" required defaultValue={v.link} placeholder={`https://aiesec.org/opportunity/${s.slug}/…`} /></Field>
      <Field label="Booklet or details link" hint="Optional. Use a view-only link that doesn’t run out"><input name="details_url" type="url" defaultValue={v.details_url} /></Field>
    </>}</Form>
  )
}

export function PriceForm({ side, price, countries }: { side: Side; price?: Price; countries: string[] }) {
  const money = (v: Vals, name: string, label: string) => <Field label={label}><input name={name} inputMode="numeric" defaultValue={v[name]} /></Field>
  return (
    <Form action={act.savePrice} submit={price ? 'Save changes' : 'Add country'} initial={strings(price) ?? { admin_fee: side === 'gta' ? '4000000' : '3000000', insurance: '350000' }}>{(v) => <>
      <SideField side={side} />
      {price && <input type="hidden" name="id" value={price.id} />}
      <p className="muted small">Amounts are in rupiah. Leave one empty to show it as TBA. Enter 0 if it’s free.</p>
      <div className="cols">
        <Field label="Country"><CountrySelect countries={countries} value={v.country} /></Field>
        {money(v, 'visa', 'Visa')}{money(v, 'flight', 'Flight ticket')}{money(v, 'insurance', 'Travel insurance')}
        {side === 'gv' && <>{money(v, 'fee_low', 'Project fee, minimum')}{money(v, 'fee_high', 'Project fee, maximum')}</>}{money(v, 'admin_fee', 'Administration fee')}
      </div>
      <Field label="Visa note" hint="Optional. Shows under the visa price"><input name="visa_note" defaultValue={v.visa_note} placeholder="Visa-free up to 30 days" /></Field>
      <Field label={`Link to the country’s ${SIDES[side].one} list`}><input name="link" type="url" defaultValue={v.link} /></Field>
    </>}</Form>
  )
}

export function EntryForm({ side, section, entry, nextPosition }: { side: Side; section: string; entry?: Entry; nextPosition: number }) {
  const s = sectionOf(section, side)
  return (
    <Form action={act.saveEntry} submit={entry ? 'Save changes' : 'Add'} initial={strings(entry) ?? { position: String(nextPosition) }}>{(v) => <>
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <SideField side={side} />
      <input type="hidden" name="section" value={section} />
      <div className="cols">
        <Field label={s.title}><input name="title" required defaultValue={v.title} /></Field>
        {s.grp && <Field label={s.grp}><input name="grp" defaultValue={v.grp} /></Field>}
        {s.date && <Field label="Date"><input name="date" type="date" required defaultValue={v.date} /></Field>}
        <Field label="Order" hint="Lower numbers come first"><input name="position" type="number" min="0" defaultValue={v.position} /></Field>
      </div>
      {s.url && <Field label="Link" hint="Leave empty to show “Coming soon”"><input name="url" type="url" defaultValue={v.url} /></Field>}
      {s.body && <Field label={s.body}><textarea name="body" defaultValue={v.body} rows={Math.min(14, Math.max(4, Math.ceil((v.body ?? '').length / 90)))} /></Field>}
    </>}</Form>
  )
}

export function AddAccountForm() {
  return (
    <Form action={act.addAccount} submit="Add account">{(v) => <div className="cols">
      <Field label="Name"><input name="name" required autoComplete="off" defaultValue={v.name} /></Field>
      <Field label="Email"><input name="email" type="email" required autoComplete="off" defaultValue={v.email} /></Field>
      <Field label="Role" hint="Owners can also manage accounts"><select name="role" defaultValue={v.role || 'editor'}><option value="editor">Editor</option><option value="owner">Owner</option></select></Field>
      <NewPassword label="First password" />
    </div>}</Form>
  )
}
export function ResetPasswordForm({ id }: { id: number }) {
  return <Form action={act.resetPassword} submit="Set password">{() => <><input type="hidden" name="id" value={id} /><NewPassword label="New password" /></>}</Form>
}
export function OwnPasswordForm() {
  return (
    <Form action={act.changeOwnPassword} submit="Change password">{() => <div className="cols">
      <Field label="Current password"><input name="old" type="password" autoComplete="current-password" required /></Field>
      <NewPassword label="New password" />
    </div>}</Form>
  )
}
