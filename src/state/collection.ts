import { spots, type Spot } from '../config/routes'

const key = 'vario-rush.spots.v1'
const collected = new Set<Spot>()
try {
  const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (Array.isArray(saved)) {
    for (const id of Object.keys(spots) as Spot[]) if (saved.includes(id)) collected.add(id)
  }
} catch { /* Mode privat atau data lama rusak. Koleksi sesi tetap berfungsi. */ }

export function collect(spot: Spot) {
  if (collected.has(spot)) return
  collected.add(spot)
  try {
    localStorage.setItem(key, JSON.stringify([...collected]))
  } catch { /* Penyimpanan diblokir browser. */ }
}
export function badge() {
  return 'Spot Terkumpul: ' + collected.size + '/4'
}
