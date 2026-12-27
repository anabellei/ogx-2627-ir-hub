import data from '@/data/countries.json'

export type Place = { code: string; name: string; x: number; y: number; lat: number; lng: number; capital: string; languages: string[]; currency: string; cur?: string; idr?: number }
export const WORLD: Place[] = data
export const placeOf = (name: string) => WORLD.find((c) => c.name === name)
/** Rupiah for one US dollar, from the same day as the other rates in countries.json. */
export const USD_IDR = placeOf('United States')?.idr ?? 18000
/** Jakarta on the same map projection as the country pins. */
export const JAKARTA = { x: 796.75, y: 517.26, lat: -6.2, lng: 106.83 }

export function kmFromJakarta(p: Place) {
  const r = Math.PI / 180
  const h = Math.sin(((p.lat - JAKARTA.lat) * r) / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(JAKARTA.lat * r) * Math.sin(((p.lng - JAKARTA.lng) * r) / 2) ** 2
  return Math.round((12742 * Math.asin(Math.sqrt(h))) / 100) * 100
}
