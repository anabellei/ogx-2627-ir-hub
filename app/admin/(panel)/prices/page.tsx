import { deletePrice } from '../../actions'
import { Done } from '@/components/done'
import { ConfirmButton, PriceForm } from '@/components/forms'
import { requireUser } from '@/lib/auth'
import { allCountries, allPrices } from '@/lib/content'
import { fmtRange, priceTotals } from '@/lib/programs'
import { SIDES, sideOf } from '@/lib/sides'

export default async function AdminPrices({ searchParams }: { searchParams: Promise<{ done?: string; p?: string }> }) {
  await requireUser()
  const { done, p } = await searchParams, side = sideOf(p)
  const [prices, tabs] = await Promise.all([allPrices(side), allCountries(side)])
  const countries = tabs.map((c) => c.name), waiting = prices.some((p) => !countries.includes(p.country))
  return (
    <div className="wrap">
      <header className="head"><div><h1>Prices</h1><p>{SIDES[side].name}. Totals are added up for you{waiting && '. Countries without a tab stay hidden until you add them'}</p></div></header>
      <Done done={done} />
      {prices.map((p) => {
        const t = priceTotals(p)
        return (
          <details key={p.id} className="card" style={{ display: 'block' }}>
            <summary>{p.country} <span className="muted small" style={{ fontWeight: 400 }}>{fmtRange(t.low, t.high)}</span></summary>
            <PriceForm side={side} price={p} countries={countries.includes(p.country) ? countries : [...countries, p.country]} />
            <div style={{ marginTop: 14 }}><ConfirmButton action={deletePrice} id={p.id} label={`Delete ${p.country}`} ask={`Delete the prices for ${p.country}? This can’t be undone.`} /></div>
          </details>
        )
      })}
      <section className="card"><h2>Add a country</h2><PriceForm key={`${side}-${prices.length}`} side={side} countries={countries} /></section>
    </div>
  )
}
