'use client'
import { DateRange, useRange } from './date-range'
import { changePrograms } from '@/app/admin/actions'
import { SortHead, SortSelect } from './sort'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { fmtDate, fmtRp, inRange, sortPrograms, stateOf, warningsFor, type Program, type Sort } from '@/lib/programs'
import { adminHref, SIDES, type Side } from '@/lib/sides'

const LABEL = { open: 'Open', closed: 'Closed', expired: 'Expired' }

export function AdminPrograms({ side, programs, today }: { side: Side; programs: Program[]; today: string }) {
  const range = useRange()
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [busy, start] = useTransition()
  const [text, setText] = useState('')
  const [sort, setSort] = useState<Sort>({ by: 'deadline', down: false })
  const [hide, setHide] = useState(false)
  const [check, setCheck] = useState(false)
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  const rows = sortPrograms(programs.filter((p) => {
    const t = `${p.name} ${p.country} ${p.host} ${p.link} ${p.field}`.toLowerCase()
    return words.every((w) => t.includes(w)) && inRange(p, range.from, range.to) && (!hide || stateOf(p, today) !== 'expired') && (!check || warningsFor(p).length > 0)
  }), sort, today)
  const chosen = rows.filter((p) => picked.has(p.id)).map((p) => p.id) // never acts on rows the filters hide
  const change = (what: string) => start(async () => { await changePrograms(chosen, what); setPicked(new Set()) })
  return (
    <section className="card">
      <DateRange {...range} />
      <div className="admin-filters">
        <label className="field"><span>Search</span><input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={`${SIDES[side].One}, country, city or link`} /></label>
        <SortSelect side={side} sort={sort} onSort={setSort} />
      </div>
      <div className="row">
        <label className="check"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />Hide expired</label>
        <label className="check"><input type="checkbox" checked={check} onChange={(e) => setCheck(e.target.checked)} />Only ones that need checking</label>
        <span className="muted" role="status">{rows.length} shown</span>
      </div>
      {chosen.length > 0 && <div className="savebar"><strong role="status">{chosen.length} selected</strong>
        <button type="button" className="btn quiet slim" disabled={busy} onClick={() => change('Closed')}>Mark closed</button>
        <button type="button" className="btn quiet slim" disabled={busy} onClick={() => change('Slot Available')}>Mark available</button>
        <button type="button" className="btn danger slim" disabled={busy} onClick={() => { if (confirm(`Delete ${chosen.length} ${chosen.length === 1 ? 'program' : 'programs'}? This can’t be undone.`)) change('delete') }}>Delete</button>
        <button type="button" className="linkish" onClick={() => setPicked(new Set())}>Clear selection</button></div>}
      <div className="scroll"><table className="sheet">
        <thead><tr><th><input type="checkbox" aria-label="Select all shown" checked={rows.length > 0 && chosen.length === rows.length} onChange={(e) => setPicked(new Set(e.target.checked ? rows.map((p) => p.id) : []))} /></th><SortHead by="name" sort={sort} onSort={setSort}>{SIDES[side].One}</SortHead><SortHead by="country" sort={sort} onSort={setSort}>Country</SortHead><th>Status</th><SortHead by="deadline" sort={sort} onSort={setSort}>Deadline</SortHead><SortHead by="start" sort={sort} onSort={setSort}>Dates</SortHead><SortHead by="fee" sort={sort} onSort={setSort} num>{SIDES[side].fee}</SortHead><th>Last change</th><th>Actions</th></tr></thead>
        <tbody>{rows.map((p) => {
          const st = stateOf(p, today)
          return (
            <tr key={p.id} className={st === 'expired' ? 'off' : ''}>
              <td><input type="checkbox" aria-label={`Select ${p.name}, ${p.country}`} checked={picked.has(p.id)} onChange={() => setPicked((s) => { const n = new Set(s); if (!n.delete(p.id)) n.add(p.id); return n })} /></td>
              <td><strong>{p.name}</strong>{p.field && <div className="small muted">{p.field}</div>}{warningsFor(p).map((w) => <div key={w} className="warn">{w}</div>)}</td>
              <td>{p.country}<br /><span className="small muted">{p.host}</span></td>
              <td><span className={`pill ${st}`}>{LABEL[st]}</span></td>
              <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(p.deadline)}</td>
              <td className="small">{fmtDate(p.start_date)} to {fmtDate(p.end_date)}</td>
              <td className="num">{fmtRp(p.fee)}</td>
              <td className="small muted">{p.updated_by}</td>
              <td><div className="row" style={{ flexWrap: 'nowrap' }}><Link href={adminHref(`/admin/programs/${p.id}`, side)} aria-label={`Edit ${p.name}, ${p.country}`}>Edit</Link><Link href={adminHref('/admin/programs/new', side, { from: String(p.id) })} aria-label={`Copy ${p.name}, ${p.country}`}>Copy</Link></div></td>
            </tr>
          )
        })}</tbody>
      </table></div>
      {!rows.length && <p className="muted">{programs.length ? 'Nothing matches.' : `No ${SIDES[side].many} yet. Press “Paste from a sheet” or “Add one” above.`}</p>}
    </section>
  )
}
