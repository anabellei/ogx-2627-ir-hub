import Link from 'next/link'
import { CostBars } from '@/components/cost-bars'
import { allPrices, entriesOf, publicData } from '@/lib/content'
import { USD_IDR } from '@/lib/world'
import { countryHref, fmtRp, kurs, priceTotals } from '@/lib/programs'

export const metadata = { title: 'Cost' }

/** Breaks after "to" when the column is narrow, never inside an amount. */
const Range = ({ lo, hi }: { lo: number; hi: number }) => <span><span className="nowrap">{fmtRp(lo)}{hi > lo && ' to'}</span>{hi > lo && <> <span className="nowrap">{fmtRp(hi)}</span></>}</span>

export default async function Prices() {
  const [all, notes, { tabs }] = await Promise.all([allPrices(), entriesOf('price_note'), publicData()])
  const names = new Set(tabs.map((t) => t.name))
  const prices = all.filter((p) => names.has(p.country)).sort((a, b) => priceTotals(a).low - priceTotals(b).low)
  return (
    <div className="wrap">
      <header className="head"><div><h1>How much does it cost?</h1><p>From the lowest to the highest total for one trip. It depends on the project you pick</p></div></header>
      {prices.length > 0 && <CostBars prices={prices} link />}
      <section className="form"><h2>The exact numbers</h2>
        <div className="sheet-box"><table className="sheet stackable">
          <thead><tr><th>Country</th><th className="num">Flight</th><th className="num">Administration</th><th className="num">Project fee</th><th className="num">Visa</th><th className="num">Insurance</th><th className="num">Total</th></tr></thead>
          <tbody>{prices.map((p) => {
            const t = priceTotals(p)
            return (
              <tr key={p.id}>
                <td className="lead"><Link href={countryHref(p.country)}><strong>{p.country}</strong></Link></td>
                <td data-label="Flight" className="num">{fmtRp(p.flight)}</td><td data-label="Administration" className="num">{fmtRp(p.admin_fee)}</td>
                <td data-label="Project fee" className="num range"><Range lo={t.feeLow} hi={t.feeHigh} /></td><td data-label="Visa" className="num">{p.visa === 0 ? 'Free' : fmtRp(p.visa)}{p.visa_note && <small className="kurs">{p.visa_note}</small>}</td>
                <td data-label="Insurance" className="num">{fmtRp(p.insurance)}</td><td data-label="Total" className="num range"><strong><Range lo={t.low} hi={t.high} /></strong></td>
              </tr>
            )
          })}</tbody>
        </table></div>
      </section>
      {notes.length > 0 && <section className="form"><h2>Good to know</h2><ul className="ticks">{notes.map((n) => <li key={n.id}>{n.title}{n.body && `. ${n.body}`}</li>)}<li>Kurs: {kurs('USD', USD_IDR)}</li><li>TBA means the amount isn’t known yet, so it isn’t in the total</li></ul></section>}
    </div>
  )
}
