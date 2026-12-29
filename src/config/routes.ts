import { FINISH, TRACK_WIDTH } from './constants'

export const GATES = [550, 1150] as const
export const APPROACH = 150
export const RAMPS = [310, 820, 1530] as const
export const RAMP_LENGTH = 9
export const LIP = 1.05
export const RAMP_WIDTH = 3.5
export const SAFE_ZONE = 70

export function rampLanes(random: () => number) {
  const lanes = [-3.8, 0, 3.8]
  for (let i=lanes.length-1; i>0; i--) {
    const j=Math.floor(random()*(i+1))
    ;[lanes[i],lanes[j]]=[lanes[j],lanes[i]]
  }
  return lanes
}

export const spots = {
  pangalengan: { name: 'Pangalengan', place: 'Danau Cileunca', quote: 'Katanya mau ngeteh, kok malah naik perahu?' },
  ciwidey: { name: 'Ciwidey', place: 'Kawah Belerang', quote: 'Aku yang deg-degan, kok kawahnya yang ngebul?' },
  ratu: { name: 'Pelabuhan Ratu', place: 'Dermaga Sunset', quote: 'Ratunya udah sampai. Rajanya pesenin es kelapa, ya!' },
  garut: { name: 'Pantai Garut', place: 'Gazebo Karang', quote: 'Udah sejauh ini, dodol buat Mama mana?' },
} as const
export type Spot = keyof typeof spots
export type Region = 'gunung' | 'pantai'
export type Biome = 'start' | Region | Spot
export type Route = { region: Region | null, spot: Spot | null }
export const options = {
  start: ['gunung', 'pantai'],
  gunung: ['pangalengan', 'ciwidey'],
  pantai: ['ratu', 'garut'],
} as const
export function routeName(id: Region | Spot) {
  return id === 'gunung' ? 'Gunung' : id === 'pantai' ? 'Pantai' : spots[id].name
}
export const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

export function widthAt(z: number) {
  let w = TRACK_WIDTH
  for (const gate of GATES)
    w += 3 * smooth((z - gate + APPROACH) / 30) * (1 - smooth((z - gate) / 65))
  return w
}

// Integral smoothstep. Perubahan gradien dimulai dengan ketinggian dan kemiringan
// yang sama di kedua sisi gerbang. Area parkir terakhir datar.
function rise(z: number, start: number, length: number) {
  const t = (z - start) / length
  return t <= 0 ? 0 : t >= 1 ? z - start - length / 2 : length * t ** 3 * (1 - t / 2)
}
const grades: Record<Spot, number> = { pangalengan: 0.043, ciwidey: 0.087, ratu: -0.035, garut: -0.092 }
export function getElevation(z: number, route: Route) {
  z = Math.min(z, FINISH - 20)
  const start = GATES[0], split = GATES[1]
  const a = !route.region ? 0 : route.region === 'gunung' ? 0.075 : -0.067
  const b = route.spot ? grades[route.spot] : a
  const end = FINISH - 120
  const wave = (2.2 * Math.sin(z / 66) - 0.82 * Math.sin(z / 31)) * (1 - smooth((z - end) / 100))
  return wave + a * rise(z, start, APPROACH) + (b - a) * rise(z, split, APPROACH) - b * rise(z, end, 100)
}
export function slopeAt(z: number, route: Route) {
  return (getElevation(z + 1, route) - getElevation(z - 1, route)) / 2
}
export function rampHeight(z: number, x: number, lanes: number[]) {
  for (const [i,lip] of RAMPS.entries()) {
    const t = (z - lip + RAMP_LENGTH) / RAMP_LENGTH
    if (t >= 0 && t < 1 && Math.abs(x-lanes[i]) <= RAMP_WIDTH/2) return t * LIP
  }
  return 0
}

// Waktu dan tinggi tepat saat roda keluar dari sisi ramp, bahkan bila
// dalam langkah yang sama motor juga melewati jarak bibir ramp.
export function rampExit(before:number, z:number, oldX:number, x:number, lanes:number[]) {
  for(const [i,lip] of RAMPS.entries()) {
    if(before>=lip || z<=lip-RAMP_LENGTH)continue
    const center=lanes[i], half=RAMP_WIDTH/2
    if(Math.abs(oldX-center)>half || Math.abs(x-center)<=half)continue
    const edge=center+Math.sign(x-center)*half
    const fraction=(edge-oldX)/(x-oldX)
    const at=before+(z-before)*fraction
    if(at>lip-RAMP_LENGTH && at<lip)
      return {fraction,height:(at-lip+RAMP_LENGTH)*LIP/RAMP_LENGTH}
  }
}
