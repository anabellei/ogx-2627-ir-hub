import Link from 'next/link'
import shapes from '@/data/world.json'
import { countryHref } from '@/lib/programs'
import { JAKARTA, placeOf, type Place } from '@/lib/world'
import { SIDES, type Side } from '@/lib/sides'

type Pin = { name: string; open: number }
type Box = { x: number; y: number; w: number; h: number }

/** Smallest frame around the points, padded and stretched to the wanted shape. */
function frame(points: { x: number; y: number }[], pad: number, ratio: number, minW: number): Box {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y)
  let w = Math.max(minW, Math.max(...xs) - Math.min(...xs) + pad * 2), h = Math.max(...ys) - Math.min(...ys) + pad * 2
  if (w / h < ratio) w = h * ratio
  else h = w / ratio
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2 - w / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 - h / 2, w, h }
}
const arc = (p: Place) => {
  const dx = p.x - JAKARTA.x, dy = p.y - JAKARTA.y, d = Math.hypot(dx, dy)
  return `M${JAKARTA.x} ${JAKARTA.y}Q${(JAKARTA.x + p.x) / 2} ${(JAKARTA.y + p.y) / 2 - d * 0.22} ${p.x} ${p.y}`
}

function Land({ box, on, routes }: { box: Box; on: Map<string, string>; routes: Place[] }) {
  const plain = shapes.filter((s) => !on.has(s.c)).map((s) => s.d).join('')
  return (
    <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path className="land" d={plain} />
      {shapes.filter((s) => on.has(s.c)).map((s) => <path key={s.c} className={`land ${on.get(s.c)}`} d={s.d} />)}
      {routes.map((p) => <path key={p.code} className="route" d={arc(p)} />)}
    </svg>
  )
}

const WIDTH = 1080 // width the label positions are worked out for
export function WorldMap({ pins, side }: { pins: Pin[]; side: Side }) {
  const places = pins.flatMap((p) => { const at = placeOf(p.name); return at ? [{ ...p, at }] : [] })
  if (!places.length) return null
  const box = frame([JAKARTA, ...places.map((p) => p.at)], 34, 2.15, 200)
  const k = WIDTH / box.w
  const pos = (x: number, y: number) => ({ left: `${((x - box.x) / box.w) * 100}%`, top: `${((y - box.y) / box.h) * 100}%` })
  // Place each name on the first side where it hits no pin or other name. Without room it shows on hover.
  const taken = [...places.map((p) => ({ x: p.at.x * k, y: p.at.y * k, r: p.open ? 16 : 7 })), { x: JAKARTA.x * k, y: JAKARTA.y * k, r: 9 }].map((c) => [c.x - c.r, c.y - c.r, c.x + c.r, c.y + c.r])
  const hit = (a: number[]) => taken.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1])
  taken.push([JAKARTA.x * k - 112, JAKARTA.y * k - 11, JAKARTA.x * k - 11, JAKARTA.y * k + 11])
  const spot = new Map<string, string>()
  for (const p of [...places].sort((a, b) => b.open - a.open)) {
    const x = p.at.x * k, y = p.at.y * k, r = p.open ? 18 : 9, w = p.name.length * 8 + 8
    const spots: [string, number[]][] = [['right', [x + r, y - 10, x + r + w, y + 10]], ['left', [x - r - w, y - 10, x - r, y + 10]], ['top', [x - w / 2, y - r - 20, x + w / 2, y - r]], ['bottom', [x - w / 2, y + r, x + w / 2, y + r + 20]], ['corner', [x - w - 6, y + 12, x - 6, y + 32]]]
    const free = spots.find(([, b]) => !hit(b) && b[0] > box.x * k && b[2] < (box.x + box.w) * k)
    spot.set(p.name, free?.[0] ?? 'hover')
    if (free) taken.push(free[1])
  }
  return (
    <div className="map-scroll"><div className="map" style={{ aspectRatio: `${box.w} / ${box.h}` }}>
      <Land box={box} on={new Map(places.map((p) => [p.at.code, p.open ? 'open' : 'partner']))} routes={places.filter((p) => p.open).map((p) => p.at)} />
      <span className="home-pin" style={pos(JAKARTA.x, JAKARTA.y)}><b>You, Jakarta</b></span>
      {places.map((p) => (
        <Link key={p.name} href={countryHref(p.name, side)} className={`pin ${spot.get(p.name)}`} data-open={p.open > 0} style={pos(p.at.x, p.at.y)} aria-label={`${p.name}, ${p.open} open ${SIDES[side].many}`}>
          {p.open > 0 && <span>{p.open}</span>}<b>{p.name}</b>
        </Link>
      ))}
    </div></div>
  )
}

export function CountryMap({ place }: { place: Place }) {
  const box = frame([JAKARTA, place], 30, 1.75, 90)
  const pos = (x: number, y: number) => ({ left: `${((x - box.x) / box.w) * 100}%`, top: `${((y - box.y) / box.h) * 100}%` })
  return (
    <div className="map small-map" style={{ aspectRatio: '1.75' }}>
      <Land box={box} on={new Map([[place.code, 'open']])} routes={[place]} />
      <span className="home-pin" style={pos(JAKARTA.x, JAKARTA.y)}><b>Jakarta</b></span>
      <span className="pin top" data-open="false" style={pos(place.x, place.y)}><b>{place.name}</b></span>
    </div>
  )
}
