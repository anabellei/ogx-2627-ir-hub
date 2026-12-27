import Link from 'next/link'
import { deleteCountry, moveCountry, toggleCountry } from '../../actions'
import { AddCountryForm, CountryIntroForm } from '@/components/forms'
import { requireUser } from '@/lib/auth'
import { allCountries, allPrices, allPrograms } from '@/lib/content'
import { countryHref, stateOf, todayJakarta } from '@/lib/programs'
import { WORLD } from '@/lib/world'
import { SIDES, sideOf } from '@/lib/sides'

export default async function AdminCountries({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await requireUser()
  const side = sideOf((await searchParams).p)
  const [countries, programs, prices] = await Promise.all([allCountries(side), allPrograms(side), allPrices(side)])
  const today = todayJakarta(), have = new Set(countries.map((c) => c.name))
  return (
    <div className="wrap">
      <header className="head"><div><h1>Countries</h1><p>Each one is a tab in the {SIDES[side].name} menu and a pin on the map</p></div></header>
      <section className="card"><h2>Add a country</h2><AddCountryForm side={side} key={`${side}-${countries.length}`} options={WORLD.filter((c) => !have.has(c.name)).map((c) => c.name)} /></section>
      {countries.length > 0 && <div className="sheet-box"><table className="sheet">
        <thead><tr><th>Order</th><th>Country</th><th className="num">Open</th><th className="num">All programs</th><th>On the site</th><th>Intro text</th><th>Remove</th></tr></thead>
        <tbody>{countries.map((c, i) => {
          const mine = programs.filter((p) => p.country === c.name)
          const used = mine.length > 0 || prices.some((p) => p.country === c.name)
          return (
            <tr key={c.id} className={c.visible ? '' : 'off'}>
              <td><form action={moveCountry} className="row" style={{ flexWrap: 'nowrap', gap: 6 }}><input type="hidden" name="id" value={c.id} />
                <button className="btn quiet slim" name="step" value="up" disabled={i === 0} aria-label={`Move ${c.name} up`}>↑</button>
                <button className="btn quiet slim" name="step" value="down" disabled={i === countries.length - 1} aria-label={`Move ${c.name} down`}>↓</button></form></td>
              <td>{c.visible ? <Link href={countryHref(c.name, side)}><strong>{c.name}</strong></Link> : <strong>{c.name}</strong>}</td>
              <td className="num">{mine.filter((p) => stateOf(p, today) === 'open').length}</td><td className="num">{mine.length}</td>
              <td><form action={toggleCountry} className="row"><input type="hidden" name="id" value={c.id} /><span>{c.visible ? 'Shown' : 'Hidden'}</span><button className="btn quiet slim" aria-label={`${c.visible ? 'Hide' : 'Show'} ${c.name}`}>{c.visible ? 'Hide' : 'Show'}</button></form></td>
              <td><details><summary>{c.intro ? 'Edit' : 'Add'}</summary><CountryIntroForm id={c.id} intro={c.intro} /></details></td>
              <td>{used ? <span className="muted small">Has programs or prices</span> : <form action={deleteCountry}><input type="hidden" name="id" value={c.id} /><button className="btn danger slim" aria-label={`Remove ${c.name}`}>Remove</button></form>}</td>
            </tr>
          )
        })}</tbody>
      </table></div>}
      <p className="muted">Countries are also added by themselves when you paste from a sheet. Hiding one also hides its {SIDES[side].many} and prices from visitors.</p>
    </div>
  )
}
