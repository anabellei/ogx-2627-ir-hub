'use client'
import Link from 'next/link'
import { Fragment, useState } from 'react'
import type { Item } from '@/lib/content'
import { closesIn, countryHref, daysBetween, fmtDate, fmtRp, goalOf, inRange, sortPrograms, stateOf, weeksOf, type Sort } from '@/lib/programs'
import { DateRange, useRange } from './date-range'
import { Goal } from './goal'
import { Icon } from './icons'
import { SortHead, SortSelect } from './sort'

type Props = { programs: Item[]; today: string; showCountry?: boolean; plain?: boolean; query?: string }

/** Projects as sheet rows. `plain` leaves out the filters, for short lists. */
export function ProjectTable({ programs, today, showCountry = false, plain = false, query = '' }: Props) {
  const range = useRange()
  const [text, setText] = useState(query)
  const [sdg, setSdg] = useState('')
  const [sort, setSort] = useState<Sort>({ by: 'deadline', down: false })
  const [hide, setHide] = useState(false)
  const [meals, setMeals] = useState(false)
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  const sdgs = [...new Set(programs.map((p) => goalOf(p.sdg)?.n).filter((n) => n != null))].sort((a, b) => +a - +b)
  const rows = sortPrograms(programs.filter((p) => {
    const g = goalOf(p.sdg)
    const t = `${p.name} ${p.country} ${p.host} ${g ? `sdg ${g.n} ${g.name}` : ''} ${p.about}`.toLowerCase()
    return words.every((w) => t.includes(w)) && (!sdg || g?.n === sdg) && (plain || inRange(p, range.from, range.to)) && (!meals || p.meals !== 'Not Included') && (!hide || stateOf(p, today) !== 'expired')
  }), sort, today)
  const live = rows.filter((p) => stateOf(p, today) !== 'expired')
  const old = rows.filter((p) => stateOf(p, today) === 'expired')
  const cols = showCountry ? 9 : 8
  const head = { sort, onSort: setSort }

  return (
    <div className="form">
      {!plain && <>
        <div className="panel">
        <DateRange {...range} />
        {programs.length > 8 && <div className="filters">
          <label className="field"><span>Search</span><input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={showCountry ? 'Project, country or city' : 'Project or city'} /></label>
          <label className="field"><span>SDG</span><select value={sdg} onChange={(e) => setSdg(e.target.value)}><option value="">All SDGs</option>{sdgs.map((n) => <option key={n} value={n}>SDG {n}: {goalOf(n)!.name}</option>)}</select></label>
        </div>}
        <SortSelect {...head} />
        <div className="row">
          <label className="check"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />Hide expired projects</label>
          <label className="check"><input type="checkbox" checked={meals} onChange={(e) => setMeals(e.target.checked)} />Meals covered</label>
          <span className="muted" role="status">{live.length} open{!hide && `, ${old.length} expired`}</span>
        </div>
        </div>
      </>}
      <div className="sheet-box">
        <table className="sheet stackable">
          <thead><tr>
            <SortHead by="name" {...head}>Project</SortHead>
            {showCountry && <SortHead by="country" {...head}>Country</SortHead>}
            <SortHead by="deadline" {...head}>Apply by</SortHead>
            <SortHead by="start" {...head}>Project dates</SortHead>
            <SortHead by="weeks" {...head} num>Weeks</SortHead>
            <SortHead by="fee" {...head} num>Project fee</SortHead>
            <th>Room</th><th>Meals</th><th>Apply</th>
          </tr></thead>
          <tbody>
            {live.map((p) => <Row key={p.id} p={p} today={today} showCountry={showCountry} cols={cols} />)}
            {live.length === 0 && <tr><td colSpan={cols} className="note"><strong>{range.from || range.to ? 'Nothing open inside these dates.' : 'Nothing open here right now.'}</strong> New projects are added through the year. You can also <a href="https://aiesec.org/search?programmes=7" target="_blank" rel="noopener noreferrer">search aiesec.org</a>.</td></tr>}
            {old.length > 0 && <tr className="band"><td colSpan={cols}>Expired, shown so you know what usually opens</td></tr>}
            {old.map((p) => <Row key={p.id} p={p} today={today} showCountry={showCountry} cols={cols} />)}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Row({ p, today, showCountry, cols }: { p: Item; today: string; showCountry: boolean; cols: number }) {
  const [open, setOpen] = useState(false)
  const state = stateOf(p, today)
  const soon = state === 'open' && daysBetween(today, p.deadline) <= 7
  const meals = p.meals.match(/\dx/)?.[0]
  return (
    <Fragment>
      <tr className={state === 'open' ? '' : 'off'}>
        <td className="lead">
          <button type="button" className="expand" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="chevron" size={18} /><strong>{p.name}</strong></button>
          <Goal sdg={p.sdg} />
        </td>
        {showCountry && <td data-label="Country"><Link href={countryHref(p.country)}>{p.country}</Link></td>}
        <td data-label="Apply by"><span className="nowrap">{fmtDate(p.deadline)}</span> <span className={`pill ${soon ? 'soon' : state}`}>{state === 'closed' ? 'Closed' : closesIn(p.deadline, today)}</span></td>
        <td data-label="Project dates"><span className="nowrap">{fmtDate(p.start_date)}</span> <span className="nowrap">to {fmtDate(p.end_date)}</span></td>
        <td data-label="Weeks" className="num">{weeksOf(p) ?? 'TBA'}</td>
        <td data-label="Project fee" className="num"><strong>{fmtRp(p.fee)}</strong></td>
        <td data-label="Room">{p.accommodation ? <span className="yes"><Icon name="check" size={17} />Yes</span> : <span className="muted">No</span>}</td>
        <td data-label="Meals">{meals ? <span className="yes"><Icon name="check" size={17} />{meals} a day</span> : <span className="muted">No</span>}</td>
        <td className="go">{state === 'open'
          ? <a className="btn slim" href={p.link} target="_blank" rel="noopener noreferrer" aria-label={`Apply for ${p.name}, ${p.country}, on aiesec.org`}>Apply</a>
          : <span className="muted">{state === 'closed' ? 'Closed' : 'Expired'}</span>}</td>
      </tr>
      {open && (
        <tr className="detail"><td colSpan={cols}>
          <p>{p.about || 'See aiesec.org for what this project is about.'}</p>
          <dl>
            <div><dt>Where</dt><dd>{p.host ? `${p.host}, ` : ''}{p.country}</dd></div>
            <div><dt>Transport on first work day</dt><dd>{p.transportation ? 'Included' : 'Not included'}</dd></div>
            <div><dt>Who can join</dt><dd>{p.requirement ?? 'Anyone'}</dd></div>
          </dl>
          <p className="row"><a href={p.link} target="_blank" rel="noopener noreferrer">Full description on aiesec.org</a>{p.details_url && <a href={p.details_url} target="_blank" rel="noopener noreferrer">Project booklet</a>}</p>
        </td></tr>
      )}
    </Fragment>
  )
}
