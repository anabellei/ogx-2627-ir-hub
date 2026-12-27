import Link from 'next/link'
import { countryHref, fmtRange, fmtRp, fmtShortRange, priceTotals, type Price } from '@/lib/programs'
import type { Side } from '@/lib/sides'

const PARTS = [
  ['Visa', (p: Price) => p.visa ?? 0],
  ['Flight', (p: Price) => p.flight ?? 0],
  ['Administration fee', (p: Price) => p.admin_fee],
  ['Insurance', (p: Price) => p.insurance ?? 0],
  ['Project fee, minimum', (p: Price) => priceTotals(p).feeLow],
] as const

/** One bar per country. The striped end is the part of the project fee that depends on the project. */
export function CostBars({ prices, side, link = false }: { prices: Price[]; side: Side; link?: boolean }) {
  const max = Math.max(1, ...prices.map((p) => priceTotals(p).high))
  const parts = PARTS.map(([name, get], i) => ({ name, get, cls: `s${i + 1}` })).filter(({ get }) => prices.some((p) => get(p) > 0))
  const varies = prices.some((p) => priceTotals(p).high > priceTotals(p).low)
  return (
    <div className="viz">
      <ul className="legend">{parts.map(({ name, cls }) => <li key={name}><i className={cls} />{name}</li>)}{varies && <li><i className="varies" />Project fee, depends on the project</li>}</ul>
      <div className="bars">
        {prices.map((p) => {
          const t = priceTotals(p)
          return (
            <div key={p.id} className="bar-row">
              {link && <Link href={countryHref(p.country, side)}>{p.country}</Link>}
              <div className="bar">
                {parts.map(({ name, get, cls }) => get(p) > 0 && <span key={name} tabIndex={0} className={cls} style={{ width: `${(get(p) / max) * 100}%` }} data-tip={`${name}: ${fmtRp(get(p))}`} aria-label={`${p.country}, ${name}: ${fmtRp(get(p))}`} role="img" />)}
                {t.high > t.low && <span tabIndex={0} className="varies" style={{ width: `${((t.high - t.low) / max) * 100}%` }} data-tip={`Project fee: ${fmtRange(t.feeLow, t.feeHigh)}`} aria-label={`${p.country}, project fee: ${fmtRange(t.feeLow, t.feeHigh)}`} role="img" />}
              </div>
              <span className="bar-end"><strong>{fmtShortRange(t.low, t.high)}</strong>{p.visa == null && <small> + visa</small>}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
