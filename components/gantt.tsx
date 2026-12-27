'use client'
import Link from 'next/link'
import { useState } from 'react'
import { closesIn, countryHref, daysBetween, fmtDate, inRange, sortPrograms, stateOf, type Program, type Sort } from '@/lib/programs'
import { DateRange, useRange } from './date-range'
import { SortSelect } from './sort'
import { SIDES, type Side } from '@/lib/sides'

const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const nextMonth = (m: string) => { const [y, n] = m.split('-').map(Number); return n === 12 ? `${y + 1}-01` : `${y}-${String(n + 1).padStart(2, '0')}` }

export function Gantt({ side, programs, today }: { side: Side; programs: Program[]; today: string }) {
  const range = useRange()
  const [sort, setSort] = useState<Sort>({ by: 'deadline', down: false })
  const [old, setOld] = useState(false)
  const fits = programs.filter((p) => inRange(p, range.from, range.to))
  const expired = fits.filter((p) => stateOf(p, today) === 'expired').length
  const rows = sortPrograms(fits.filter((p) => stateOf(p, today) === 'open' || (old && stateOf(p, today) === 'expired')), sort, today)
  const edges = rows.flatMap((p) => [p.deadline, p.start_date, p.end_date]).filter((d) => d != null).sort()
  const first = [today, ...(old ? edges.slice(0, 1) : [])].sort()[0], last = [today, ...edges.slice(-1)].sort().at(-1)!
  const months: string[] = []
  for (let m = first.slice(0, 7); m <= last.slice(0, 7) && months.length < 18; m = nextMonth(m)) months.push(m)
  const from = `${months[0]}-01`, total = daysBetween(from, `${nextMonth(months.at(-1)!)}-01`)
  const at = (d: string) => Math.min(100, Math.max(0, (daysBetween(from, d) / total) * 100))
  return (
    <div className="form">
      <div className="panel"><DateRange {...range} /><SortSelect side={side} sort={sort} onSort={setSort} />
        <div className="row"><label className="check"><input type="checkbox" checked={old} onChange={(e) => setOld(e.target.checked)} />Show expired {SIDES[side].many} too</label><span className="muted" role="status">{rows.length} shown{!old && expired > 0 && `, ${expired} expired`}</span></div>
      </div>
      {rows.length > 0 ? (
        <div className="viz">
          <ul className="legend"><li><i className="mark" />Last day to apply</li><li><i className="s1" />Time abroad</li><li><i className="now" />Today</li></ul>
          <div className="gantt-scroll"><div className="gantt">
            <div className="g-row g-head"><span>{SIDES[side].One}</span><div className="g-track">{months.map((m, i) => (months.length < 13 || i % 2 === 0) && <span key={m} style={{ left: `${at(`${m}-01`)}%` }}>{NAMES[+m.slice(5) - 1]}{(i === 0 || m.endsWith('-01')) && ` ${m.slice(0, 4)}`}</span>)}</div></div>
            {rows.map((p) => {
              const off = stateOf(p, today) === 'expired'
              return (
                <div key={p.id} className={`g-row ${off ? 'g-off' : ''}`}>
                  <span><Link href={countryHref(p.country, side)}><strong>{p.country}</strong></Link><br /><span className="small">{p.name}</span></span>
                  <div className="g-track">
                    {months.map((m) => <i key={m} className="g-line" style={{ left: `${at(`${m}-01`)}%` }} />)}
                    <i className="g-now" style={{ left: `${at(today)}%` }} />
                    {p.start_date && p.end_date && p.end_date > p.start_date && <span tabIndex={0} role="img" className="g-bar s1" style={{ left: `${at(p.start_date)}%`, width: `${at(p.end_date) - at(p.start_date)}%` }} data-tip={`${fmtDate(p.start_date)} to ${fmtDate(p.end_date)}`} aria-label={`Abroad from ${fmtDate(p.start_date)} to ${fmtDate(p.end_date)}`} />}
                    <span tabIndex={0} role="img" className="g-mark" style={{ left: `${at(p.deadline)}%` }} data-tip={`Apply by ${fmtDate(p.deadline)}`} aria-label={`Apply by ${fmtDate(p.deadline)}`} />
                  </div>
                  <span className="small">Apply by {fmtDate(p.deadline)}<br /><span className="muted">{closesIn(p.deadline, today)}</span></span>
                </div>
              )
            })}
          </div></div>
        </div>
      ) : <p className="viz">No {old ? '' : 'open '}{SIDES[side].many} fit these dates.{expired > 0 && !old && ` ${expired} expired ${expired === 1 ? 'one does' : 'ones do'}: tick “Show expired ${SIDES[side].many} too” to see what usually opens.`}</p>}
    </div>
  )
}
