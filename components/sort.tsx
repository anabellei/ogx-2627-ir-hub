'use client'
import { COLUMNS, type Column, type Sort } from '@/lib/programs'
import type { Side } from '@/lib/sides'

type P = { sort: Sort; onSort: (s: Sort) => void }

export function SortHead({ by, sort, onSort, num, children }: P & { by: Column; num?: boolean; children: React.ReactNode }) {
  const on = sort.by === by
  return (
    <th className={num ? 'num' : undefined} aria-sort={on ? (sort.down ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className="sort" data-on={on} onClick={() => onSort({ by, down: on ? !sort.down : false })}>{children}<span aria-hidden="true">{on ? (sort.down ? '▼' : '▲') : '↕'}</span></button>
    </th>
  )
}

/** Two plain questions: sort by what, and in which direction. */
export function SortSelect({ sort, onSort, side }: P & { side: Side }) {
  const own: Partial<Record<string, string>> = side === 'gta' ? { name: 'Internship', fee: 'Program fee' } : {}
  return (
    <div className="sorter">
      <label className="field"><span>Sort by</span>
        <select value={sort.by} onChange={(e) => onSort({ ...sort, by: e.target.value as Column })}>{Object.entries(COLUMNS).map(([k, [name]]) => <option key={k} value={k}>{own[k] ?? name}</option>)}</select>
      </label>
      <div className="field"><span id="order">Order</span>
        <div className="pick" role="group" aria-labelledby="order">
          {[false, true].map((down) => (
            <button key={String(down)} type="button" aria-pressed={sort.down === down} onClick={() => onSort({ ...sort, down })}><b>{down ? '↓ Descending' : '↑ Ascending'}</b><small>{COLUMNS[sort.by][down ? 2 : 1]}</small></button>
          ))}
        </div>
      </div>
    </div>
  )
}
