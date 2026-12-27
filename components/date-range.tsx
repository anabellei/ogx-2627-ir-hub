'use client'
import { useSearchParams } from 'next/navigation'
import { cleanDate } from '@/lib/programs'

/** The chosen dates live in the address, so a filtered page can be shared or reloaded. */
export function useRange() {
  const params = useSearchParams()
  const from = cleanDate(params.get('from') ?? '') ?? '', to = cleanDate(params.get('to') ?? '') ?? ''
  const setRange = (f: string, t: string) => {
    const p = new URLSearchParams(window.location.search)
    for (const [k, v] of [['from', f], ['to', t]]) if (v) p.set(k, v); else p.delete(k)
    window.history.replaceState(null, '', p.size ? `?${p}` : window.location.pathname)
  }
  return { from, to, setRange }
}

export function DateRange({ from, to, setRange }: ReturnType<typeof useRange>) {
  return (
    <div className="range-box">
      <div className="dates">
        <label className="field"><span>Starts on or after</span><input type="date" value={from} onChange={(e) => setRange(e.target.value, to)} /></label>
        <label className="field"><span>Ends on or before</span><input type="date" value={to} onChange={(e) => setRange(from, e.target.value)} /></label>
        {(from || to) && <button type="button" className="btn quiet" onClick={() => setRange('', '')}>Clear dates</button>}
      </div>
      {from && to && from > to && <p className="msg err" role="alert">The end date is before the start date.</p>}
    </div>
  )
}
