'use client'
import Link from 'next/link'
import { Fragment, useState } from 'react'
import { ADMIN_FEE, closesIn, countryHref, daysBetween, fmtDate, fmtRp, goalOf, inRange, sortPrograms, stateOf, weeksOf, type Program, type Sort } from '@/lib/programs'
import { DateRange, useRange } from './date-range'
import { Goal } from './goal'
import { Icon } from './icons'
import { SortHead, SortSelect } from './sort'
import { SIDES, type Side } from '@/lib/sides'

type Props = { side: Side; programs: Program[]; today: string; showCountry?: boolean; plain?: boolean; query?: string }

/** Projects as sheet rows. `plain` leaves out the filters, for short lists. */
export function ProjectTable({ side, programs, today, showCountry = false, plain = false, query = '' }: Props) {
  const range = useRange()
  const [text, setText] = useState(query)
  const [topic, setTopic] = useState('')
  const [sort, setSort] = useState<Sort>({ by: 'deadline', down: false })
  const [hide, setHide] = useState(false)
  const [extra, setExtra] = useState(false)
  const gv = side === 'gv', s = SIDES[side]
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  const topicOf = (p: Program) => (gv ? goalOf(p.sdg)?.n : p.field) || ''
  const topics = [...new Set(programs.map(topicOf).filter(Boolean))].sort((a, b) => (gv ? +a - +b : a.localeCompare(b)))
  const rows = sortPrograms(programs.filter((p) => {
    const g = goalOf(p.sdg)
    const t = `${p.name} ${p.country} ${p.host} ${g ? `sdg ${g.n} ${g.name}` : ''} ${p.field} ${p.work_type} ${p.about}`.toLowerCase()
    return words.every((w) => t.includes(w)) && (!topic || topicOf(p) === topic) && (plain || inRange(p, range.from, range.to)) && (!extra || (gv ? p.meals !== 'Not Included' : p.work_type === 'Remote')) && (!hide || stateOf(p, today) !== 'expired')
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
          <label className="field"><span>Search</span><input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={showCountry ? `${s.One}, country or city` : `${s.One} or city`} /></label>
          <label className="field"><span>{gv ? 'SDG' : 'Field'}</span><select value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">{gv ? 'All SDGs' : 'All fields'}</option>{topics.map((t) => <option key={t} value={t}>{gv ? `SDG ${t}: ${goalOf(t)!.name}` : t}</option>)}</select></label>
        </div>}
        <SortSelect side={side} {...head} />
        <div className="row">
          <label className="check"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />Hide expired {s.many}</label>
          <label className="check"><input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} />{gv ? 'Meals covered' : 'Remote only'}</label>
          <span className="muted" role="status">{live.length} open{!hide && `, ${old.length} expired`}</span>
        </div>
        </div>
      </>}
      <div className="sheet-box">
        <table className="sheet stackable">
          <thead><tr>
            <SortHead by="name" {...head}>{s.One}</SortHead>
            {showCountry && <SortHead by="country" {...head}>Country</SortHead>}
            <SortHead by="deadline" {...head}>Apply by</SortHead>
            <SortHead by="start" {...head}>{gv ? 'Project dates' : 'Dates'}</SortHead>
            <SortHead by="weeks" {...head} num>Weeks</SortHead>
            <SortHead by="fee" {...head} num>{s.fee}</SortHead>
            <th>{gv ? 'Room' : 'Salary'}</th><th>{gv ? 'Meals' : 'Where'}</th><th>Apply</th>
          </tr></thead>
          <tbody>
            {live.map((p) => <Row side={side} key={p.id} p={p} today={today} showCountry={showCountry} cols={cols} />)}
            {live.length === 0 && <tr><td colSpan={cols} className="note"><strong>{range.from || range.to ? 'Nothing open inside these dates.' : 'Nothing open here right now.'}</strong> New {s.many} are added through the year. You can also <a href={s.search} target="_blank" rel="noopener noreferrer">search aiesec.org</a>.</td></tr>}
            {old.length > 0 && <tr className="band"><td colSpan={cols}>Expired, shown so you know what usually opens</td></tr>}
            {old.map((p) => <Row side={side} key={p.id} p={p} today={today} showCountry={showCountry} cols={cols} />)}
          </tbody>
        </table>
      </div>
      {gv && live.length > 0 && <p className="muted">The project fee goes to the host. AIESEC in BINUS’s administration fee ({fmtRp(ADMIN_FEE)}) is separate.</p>}
    </div>
  )
}

function Row({ side, p, today, showCountry, cols }: { side: Side; p: Program; today: string; showCountry: boolean; cols: number }) {
  const [open, setOpen] = useState(false)
  const state = stateOf(p, today)
  const soon = state === 'open' && daysBetween(today, p.deadline) <= 7
  const gv = side === 'gv', s = SIDES[side], meals = p.meals.match(/\dx/)?.[0]
  return (
    <Fragment>
      <tr className={state === 'open' ? '' : 'off'}>
        <td className="lead">
          <button type="button" className="expand" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="chevron" size={18} /><strong>{p.name}</strong></button>
          {gv ? <Goal sdg={p.sdg} /> : p.field && <span className="goal small muted">{p.field}</span>}
        </td>
        {showCountry && <td data-label="Country"><Link href={countryHref(p.country, side)}>{p.country}</Link></td>}
        <td data-label="Apply by"><span className="nowrap">{fmtDate(p.deadline)}</span> <span className={`pill ${soon ? 'soon' : state}`}>{state === 'closed' ? 'Closed' : closesIn(p.deadline, today)}</span></td>
        <td data-label={gv ? 'Project dates' : 'Dates'}><span className="nowrap">{fmtDate(p.start_date)}</span> <span className="nowrap">to {fmtDate(p.end_date)}</span></td>
        <td data-label="Weeks" className="num">{weeksOf(p) ?? 'TBA'}</td>
        <td data-label={s.fee} className="num"><strong>{fmtRp(p.fee)}</strong></td>
        {gv ? <><td data-label="Room">{p.accommodation ? <span className="yes"><Icon name="check" size={17} />Yes</span> : <span className="muted">No</span>}</td>
        <td data-label="Meals">{meals ? <span className="yes"><Icon name="check" size={17} />{meals} a day</span> : <span className="muted">No</span>}</td></>
          : <><td data-label="Salary">{p.salary || <span className="muted">See aiesec.org</span>}</td><td data-label="Where" className="nowrap">{p.work_type || <span className="muted">TBA</span>}</td></>}
        <td className="go">{state === 'open'
          ? <a className="btn slim" href={p.link} target="_blank" rel="noopener noreferrer" aria-label={`Apply for ${p.name}, ${p.country}, on aiesec.org`}>Apply</a>
          : <span className="muted">{state === 'closed' ? 'Closed' : 'Expired'}</span>}</td>
      </tr>
      {open && (
        <tr className="detail"><td colSpan={cols}>
          <p>{p.about || 'See aiesec.org for what this {s.one} is about.'}</p>
          <dl>
            <div><dt>Where</dt><dd>{p.host ? `${p.host}, ` : ''}{p.country}</dd></div>
            {!gv && <><div><dt>Accommodation</dt><dd>{p.accommodation ? 'Included' : 'See aiesec.org'}</dd></div><div><dt>Meals</dt><dd>{meals ? `${meals} a day` : 'See aiesec.org'}</dd></div></>}
            {(gv || p.transportation) && <div><dt>Transport on first work day</dt><dd>{p.transportation ? 'Included' : 'Not included'}</dd></div>}
            <div><dt>Who can join</dt><dd>{p.requirement ?? (gv ? 'Anyone' : 'See aiesec.org')}</dd></div>
          </dl>
          <p className="row"><a href={p.link} target="_blank" rel="noopener noreferrer">Full description on aiesec.org</a>{p.details_url && <a href={p.details_url} target="_blank" rel="noopener noreferrer">{gv ? 'Project booklet' : 'More details'}</a>}</p>
        </td></tr>
      )}
    </Fragment>
  )
}
