import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CostBars } from '@/components/cost-bars'
import { ProjectTable } from '@/components/project-table'
import { CountryMap } from '@/components/world-map'
import { allPrices, publicData } from '@/lib/content'
import { fmtRange, fmtRp, kurs, priceTotals, slug } from '@/lib/programs'
import { kmFromJakarta, placeOf } from '@/lib/world'
import { SIDES, type Side } from '@/lib/sides'

const find = async (side: Side, s: string) => (await publicData(side)).tabs.find((c) => slug(c.name) === s)

export const countryTitle = async (side: Side, s: string) => (await find(side, s))?.name ?? 'Not found'

export async function CountryView({ side, slug: at }: { side: Side; slug: string }) {
  const c = await find(side, at), s = SIDES[side]
  if (!c) notFound()
  const [{ items, today }, prices] = await Promise.all([publicData(side), allPrices(side)])
  const place = placeOf(c.name)
  const price = prices.find((p) => p.country === c.name)
  const t = price && priceTotals(price)
  return (
    <div className="wrap">
      <div className={place ? 'country-top' : ''}>
        <div className="form">
          <header><h1>{c.name}</h1><p className="lede">{c.open ? `${c.open} ${c.open === 1 ? s.one : s.many} open now` : `No ${s.many} open right now`}</p></header>
          {c.intro && <p className="pre">{c.intro}</p>}
          <dl className="facts-list">
            {place && <>
              <div><dt>Capital</dt><dd>{place.capital}</dd></div>
              <div><dt>Main languages</dt><dd>{place.languages.join(', ')}</dd></div>
              <div><dt>Money</dt><dd>{place.currency}{place.cur && place.idr && <small className="kurs">{kurs(place.cur, place.idr)}</small>}</dd></div>
              <div><dt>From Jakarta</dt><dd>About {kmFromJakarta(place).toLocaleString('en-US')} km</dd></div>
            </>}
            {t && <div><dt>Estimated total cost</dt><dd><strong>{fmtRange(t.low, t.high)}</strong>{price.visa == null && ', plus visa'}</dd></div>}
            {price && (price.visa != null || price.visa_note) && <div><dt>Visa</dt><dd>{price.visa === 0 ? 'Free' : fmtRp(price.visa)}{price.visa_note && <small className="kurs">{price.visa_note}</small>}</dd></div>}
          </dl>
        </div>
        {place && <CountryMap place={place} />}
      </div>
      <section className="form"><h2>{s.One}s in {c.name}</h2><ProjectTable side={side} key={c.id} programs={items.filter((p) => p.country === c.name)} today={today} /></section>
      {price && <section className="form"><h2>What the money goes to</h2><CostBars side={side} prices={[price]} /><p><Link href={`${s.base}/prices`}>Compare with other countries</Link></p></section>}
    </div>
  )
}
