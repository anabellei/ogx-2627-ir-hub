'use client'
import Link from 'next/link'
import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { importPrograms, type ImportResult } from '@/app/admin/actions'
import { FIELDS, fieldsFor, handoffSide, looksTotal, MAX_ROWS, monthFirst, NEEDED, parseTsv, planRows, readGrid, readHandoff, readRow, withoutAdmin, type Cell, type Plan, type Row } from '@/lib/import'
import { MEALS, WORK_TYPES, type Program } from '@/lib/programs'
import { adminHref, SIDES, type Side } from '@/lib/sides'

const HANDOFF = '#projects='
type Grid = { sent?: boolean; fields: string[]; header: Cell[]; body: Cell[][] }
const LABEL = { new: 'New', update: 'Update', same: 'Already here', repeat: 'Repeated row', error: 'Fix' }

/** Copied sheets arrive twice: as plain text, and as HTML that also holds the links behind words like "Here". */
function readClipboard(text: string, html: string): Cell[][] {
  const rows = parseTsv(text)
  const table = html ? new DOMParser().parseFromString(html, 'text/html').querySelector('table') : null
  if (!table) return rows
  const grid: Cell[][] = []
  const trs = [...table.rows]
  trs.forEach((tr, r) => {
    let c = 0
    for (const td of tr.cells) {
      while (grid[r]?.[c]) c++
      const link = td.querySelector('a[href]')?.getAttribute('href') ?? td.getAttribute('data-sheets-hyperlink') ?? undefined
      const cell = { text: (td.textContent ?? '').replace(/\s+/g, ' ').trim(), link }
      for (let y = 0; y < Math.min(td.rowSpan, trs.length - r); y++) for (let x = 0; x < Math.min(td.colSpan, 60); x++) (grid[r + y] ??= [])[c + x] = x ? { text: '' } : cell
      c += td.colSpan
    }
  })
  const filled = grid.map((r) => Array.from(r ?? [], (c) => c ?? { text: '' })).filter((r) => r.some((c) => c.text || c.link))
  if (filled.length !== rows.length) return filled.length ? filled : rows
  return filled.map((r, y) => r.map((c, x) => ({ text: rows[y][x]?.text || c.text, link: c.link })))
}

export function ImportPrograms({ side, existing, tabs, names, world }: { side: Side; existing: Program[]; tabs: string[]; names: string[]; world: string[] }) {
  const s = SIDES[side], gv = side === 'gv', labels = useMemo(() => fieldsFor(side), [side])
  const [grid, setGrid] = useState<Grid | null>(null)
  const [edits, setEdits] = useState<Record<number, Row>>({})
  const [fill, setFill] = useState<Row>({})
  const [skip, setSkip] = useState<Set<number>>(new Set())
  const [total, setTotal] = useState<boolean | null>(null) // null: decide from the amounts
  const [onlyBad, setOnlyBad] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState('')

  const load = useCallback((cells: Cell[][], fields?: string[]) => {
    setEdits({}); setFill({}); setSkip(new Set()); setTotal(null); setOnlyBad(false); setResult(null); setError('')
    if (cells.length > MAX_ROWS + 12) { setError(`That’s more than ${MAX_ROWS} rows. Paste it in smaller parts.`); return setGrid(null) }
    const g = readGrid(cells, world, side)
    if (!g.body.length) { setError('No rows found. Copy the rows in your sheet, including the header row, then paste again.'); return setGrid(null) }
    setGrid(fields ? { ...g, fields, sent: true } : g)
  }, [world, side])

  // Projects sent from the Slot Finder arrive in the part of the address after #, which never reaches a server.
  useEffect(() => {
    const take = () => {
      const raw = window.location.hash.startsWith(HANDOFF) ? window.location.hash.slice(HANDOFF.length) : sessionStorage.getItem('handoff')
      sessionStorage.removeItem('handoff')
      if (!raw) return
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      try {
        const to = handoffSide(decodeURIComponent(raw))
        if (to !== side) { sessionStorage.setItem('handoff', raw); return window.location.replace(adminHref(window.location.pathname, to)) }
        load(readHandoff(decodeURIComponent(raw)), Object.keys(FIELDS).map((k) => (k in labels ? k : '')))
      } catch { setError('The projects from the Slot Finder didn’t arrive complete. Send them again, or fewer at once.') }
    }
    take()
    window.addEventListener('hashchange', take)
    return () => window.removeEventListener('hashchange', take)
  }, [load, side, labels])

  const lines = useMemo(() => {
    if (!grid) return []
    const at = (f: string) => grid.fields.indexOf(f)
    const us = monthFirst(grid.body.flatMap((r) => ['deadline', 'start_date', 'end_date'].map((f) => r[at(f)]?.text ?? '')))
    return grid.body.map((r) => readRow(r, grid.fields, { countries: world, names }, us)).filter((r) => r != null)
  }, [grid, names, world])
  // The Slot Finder always sends the project fee alone. A pasted sheet may hold totals.
  const canSplit = gv && !grid?.sent && lines.some(({ row }) => row.fee)
  const split = canSplit && (total ?? looksTotal(lines.map((l) => l.row)))
  const rows = useMemo(() => lines.map(({ row }, i) => {
    const r = { ...(split ? withoutAdmin(row) : row), ...edits[i] }
    for (const [k, v] of Object.entries(fill)) if (v && !r[k] && !(k === 'fee' && r.admin_fee)) r[k] = v
    return r
  }), [lines, edits, fill, split])
  const plans = useMemo(() => {
    const kept = rows.map((r, i) => i).filter((i) => !skip.has(i))
    const out: (Plan | null)[] = rows.map(() => null)
    planRows(kept.map((i) => rows[i]), existing, world, side).forEach((p, n) => { out[kept[n]] = p })
    return out
  }, [rows, skip, existing, world, side])
  const edit = useCallback((i: number, k: string, v: string) => setEdits((e) => ({ ...e, [i]: { ...e[i], [k]: v } })), [])
  const toggle = useCallback((i: number) => setSkip((s) => { const n = new Set(s); if (!n.delete(i)) n.add(i); return n }), [])

  const count = (k: Plan['kind']) => plans.filter((p) => p?.kind === k).length
  const ready = count('new') + count('update')
  const missing = grid ? NEEDED.filter((f) => !grid.fields.includes(f) && !(f === 'fee' && (!gv || grid.fields.includes('admin_fee')))) : []
  const fresh = [...new Set(plans.flatMap((p) => (p?.kind === 'new' && !tabs.includes(p.value!.country) ? [p.value!.country] : [])))]
  const adminOnly = gv && rows.some((r, i) => plans[i]?.kind === 'new' && !r.fee && r.admin_fee)

  async function save() {
    setBusy(true); setError('')
    try {
      const r = await importPrograms(rows.filter((_, i) => plans[i]?.kind === 'new' || plans[i]?.kind === 'update'), side)
      if (r.error) setError(r.error)
      else { setResult(r); setGrid(null) }
    } catch { setError('Saving didn’t work. Check your connection and that you’re still signed in, then try again.') }
    setBusy(false)
  }

  return (
    <div className="form">
      {result && <div className="msg ok" role="status"><strong>Done.</strong> {result.added} added, {result.updated} updated. {result.countries ? `${result.countries} new country ${result.countries === 1 ? 'tab' : 'tabs'}. ` : ''}<Link href={adminHref('/admin', side)}>See all {s.many}</Link></div>}
      {error && <p className="msg err" role="alert">{error}</p>}
      {!grid ? (
        <section className="card">
          {!gv && <p>You don’t need a special sheet. Any table works, as long as the first row names the columns: internship, country, deadline and link are needed. Field, salary, dates, company and on-site or remote are nice to have.</p>}
          <ol className="howto"><li>In Google Sheets or Excel, select your rows, <strong>including the header row</strong>, and copy them.</li><li>Click the box below and press <kbd>Ctrl</kbd> + <kbd>V</kbd>.</li><li>Check the preview, then press Save.</li></ol>
          <label className="field"><span>Paste your rows here</span>
            <textarea className="paste" value="" placeholder="Click here, then press Ctrl + V" onChange={(e) => { if (e.target.value.trim()) load(parseTsv(e.target.value)) }}
              onPaste={(e) => { e.preventDefault(); load(readClipboard(e.clipboardData.getData('text/plain'), e.clipboardData.getData('text/html'))) }} />
            <small>Links behind words like “Here” are kept. Columns can be in any order.</small></label>
        </section>
      ) : <>
        <section className="card">
          <div className="head"><h2>{rows.length} {rows.length === 1 ? s.one : s.many} found</h2><button type="button" className="btn quiet slim" onClick={() => setGrid(null)}>Start over</button></div>
          {missing.length > 0 && <p className="msg err">No column found for: {missing.map((f) => labels[f].toLowerCase()).join(', ')}. Match it below, or fill it in for all rows.</p>}
          <details open={missing.length > 0}><summary>Columns: {grid.fields.filter(Boolean).length} matched</summary>
            <div className="cols matcher">{grid.header.map((h, i) => (h.text || grid.body.some((r) => r[i]?.text)) && (
              <label key={i} className="field"><span>{h.text || `Column ${i + 1}`}</span>
                <select value={grid.fields[i]} onChange={(e) => { const v = e.target.value; setEdits({}); setGrid({ ...grid, fields: grid.fields.map((f, n) => (n === i ? v : v && f === v ? '' : f)) }) }}><option value="">Leave out</option>{Object.entries(labels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <small>{grid.body.find((r) => r[i]?.text)?.[i].text.slice(0, 40)}</small></label>
            ))}</div>
          </details>
          <details open={missing.length > 0}><summary>Fill in empty cells for all rows</summary>
            <div className="cols">
              <label className="field"><span>Country</span><select value={fill.country ?? ''} onChange={(e) => setFill({ ...fill, country: e.target.value })}><option value="">Leave empty</option>{world.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className="field"><span>Deadline</span><input type="date" value={fill.deadline ?? ''} onChange={(e) => setFill({ ...fill, deadline: e.target.value })} /></label>
              <label className="field"><span>{s.fee} (Rp)</span><input inputMode="numeric" value={fill.fee ?? ''} onChange={(e) => setFill({ ...fill, fee: e.target.value })} placeholder={gv ? '0' : '4000000'} /></label>
              {!gv && <label className="field"><span>On-site or remote</span><select value={fill.work_type ?? ''} onChange={(e) => setFill({ ...fill, work_type: e.target.value })}><option value="">Leave empty</option>{WORK_TYPES.map((w) => <option key={w}>{w}</option>)}</select></label>}
            </div>
          </details>
        </section>
        {adminOnly && <p className="msg warn-box">Some rows came without a project fee, so it’s saved as Rp0. If the host charges one, add it in the Project fee column.</p>}
        {canSplit && <label className="check"><input type="checkbox" checked={split} onChange={(e) => setTotal(e.target.checked)} />Fees in this sheet include the Rp3.000.000 administration fee, so take it out</label>}
        {fresh.length > 0 && <p className="msg warn-box">New country {fresh.length === 1 ? 'tab' : 'tabs'}: {fresh.join(', ')}. {fresh.length === 1 ? 'It gets' : 'They get'} a page and a map pin when you save.</p>}
        <div className="savebar">
          <button type="button" className="btn" disabled={busy || !ready} onClick={save}>{busy ? 'Saving…' : `Save ${ready} ${ready === 1 ? s.one : s.many}`}</button>
          <span role="status">{count('new')} new, {count('update')} to update{count('same') > 0 && `, ${count('same')} already here`}{count('repeat') > 0 && `, ${count('repeat')} repeated`}{count('error') > 0 && <strong className="warn">, {count('error')} to fix</strong>}</span>
          {(count('error') > 0 || onlyBad) && <label className="check"><input type="checkbox" checked={onlyBad} onChange={(e) => setOnlyBad(e.target.checked)} />Only rows to fix</label>}
        </div>
        <datalist id="known-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
        <div className="sheet-box"><table className="sheet editor">
          <thead><tr><th>Add</th><th>Status</th><th>{s.One}</th><th>Country</th><th>Host</th><th>Deadline</th><th>Starts</th><th>Ends</th><th>{s.fee} (Rp)</th><th>Link</th>{!gv && <><th>Field</th><th>Where</th><th>Salary</th></>}<th>Room</th><th>Meals</th></tr></thead>
          <tbody>{rows.map((r, i) => (!onlyBad || plans[i]?.kind === 'error') && <Line key={i} side={side} i={i} r={r} plan={plans[i]} notes={lines[i].notes} world={world} edit={edit} toggle={toggle} />)}</tbody>
        </table></div>
        {count('error') > 0 && <p className="muted">Rows to fix are left out when you save.</p>}
      </>}
    </div>
  )
}

const Line = memo(function Line({ side, i, r, plan, notes, world, edit, toggle }: { side: Side; i: number; r: Row; plan: Plan | null; notes: string[]; world: string[]; edit: (i: number, k: string, v: string) => void; toggle: (i: number) => void }) {
  const box = (k: string, label: string, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => <input aria-label={`${label}, row ${i + 1}`} value={r[k] ?? ''} onChange={(e) => edit(i, k, e.target.value)} {...more} />
  return (
    <tr className={plan ? '' : 'off'}>
      <td><input type="checkbox" checked={!!plan} onChange={() => toggle(i)} aria-label={`Add row ${i + 1}`} /></td>
      <td className="state">{plan ? <span className={`pill ${{ new: 'open', update: 'closed', same: '', repeat: '', error: 'soon' }[plan.kind]}`}>{LABEL[plan.kind]}</span> : <span className="pill">Left out</span>}
        {plan?.error && <small className="warn">{plan.error}</small>}{plan?.changes && <small>Changes {plan.changes.join(', ')}</small>}
        {plan?.twin && <small className="warn">This link is already here with other dates. If the dates changed, edit that one instead</small>}
        {notes.map((n) => <small key={n} className="warn">{n}</small>)}</td>
      <td>{box('name', 'Project', { list: 'known-names', className: 'wide' })}</td>
      <td><select aria-label={`Country, row ${i + 1}`} value={r.country ?? ''} onChange={(e) => edit(i, 'country', e.target.value)}><option value="">Pick one</option>{r.country && !world.includes(r.country) && <option>{r.country}</option>}{world.map((c) => <option key={c}>{c}</option>)}</select></td>
      <td>{box('host', 'Host')}</td>
      <td>{box('deadline', 'Deadline', { type: 'date' })}</td><td>{box('start_date', 'Starts', { type: 'date' })}</td><td>{box('end_date', 'Ends', { type: 'date' })}</td>
      <td>{box('fee', 'Fee', { inputMode: 'numeric', placeholder: side === 'gv' ? '0' : r.admin_fee })}</td>
      <td>{box('link', 'Link', { className: 'wide' })}</td>
      {side === 'gta' && <><td>{box('field', 'Field')}</td><td><select aria-label={`Where, row ${i + 1}`} value={r.work_type ?? ''} onChange={(e) => edit(i, 'work_type', e.target.value)}><option value="">Pick one</option>{WORK_TYPES.map((w) => <option key={w}>{w}</option>)}</select></td><td>{box('salary', 'Salary')}</td></>}
      <td><input type="checkbox" aria-label={`Room included, row ${i + 1}`} checked={r.accommodation === 'on'} onChange={(e) => edit(i, 'accommodation', e.target.checked ? 'on' : 'off')} /></td>
      <td><select aria-label={`Meals, row ${i + 1}`} value={r.meals ?? MEALS[0]} onChange={(e) => edit(i, 'meals', e.target.value)}>{MEALS.map((m) => <option key={m}>{m}</option>)}</select></td>
    </tr>
  )
})
