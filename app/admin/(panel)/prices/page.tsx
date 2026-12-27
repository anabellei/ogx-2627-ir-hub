import { deletePrice } from '../../actions'
import { Done } from '@/components/done'
import { ConfirmButton, PriceForm } from '@/components/forms'
import { requireUser } from '@/lib/auth'
import { allCountries, allPrices } from '@/lib/content'
import { fmtRange, priceTotals } from '@/lib/programs'

export default async function AdminPrices({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireUser()
  const [prices, { done }, tabs] = await Promise.all([allPrices(), searchParams, allCountries()])
  const countries = tabs.map((c) => c.name)
  return (
    <div className="wrap">
      <header className="head"><div><h1>Prices</h1><p>Totals are added up for you</p></div></header>
      <Done done={done} />
      {prices.map((p) => {
        const t = priceTotals(p)
        return (
          <details key={p.id} className="card" style={{ display: 'block' }}>
            <summary>{p.country} <span className="muted small" style={{ fontWeight: 400 }}>{fmtRange(t.low, t.high)}</span></summary>
            <PriceForm price={p} countries={countries} />
            <div style={{ marginTop: 14 }}><ConfirmButton action={deletePrice} id={p.id} label={`Delete ${p.country}`} ask={`Delete the prices for ${p.country}? This can’t be undone.`} /></div>
          </details>
        )
      })}
      <section className="card"><h2>Add a country</h2><PriceForm countries={countries} /></section>
    </div>
  )
}
